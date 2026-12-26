<?php
/**
 * SafeCity AI - Intelligent Civic Issue Assistance Endpoint
 * POST /php/ai_assist.php
 * Calls real Gemini API (gemini-1.5-flash) via cURL when GEMINI_API_KEY is configured,
 * with strict JSON validation, 8s timeout, and clean fallback to rule-based heuristics.
 */

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('Method not allowed. Use POST.', 405);
}

$currentUser = requireAuth();
$userText = cleanInput($_POST['description'] ?? '');
$hasImage = (!empty($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK);

$VALID_CATS = ['broken_streetlight', 'pothole', 'drainage', 'waterlogging', 'damaged_footpath', 'garbage', 'other'];
$GEMINI_MODEL = defined('GEMINI_MODEL') ? GEMINI_MODEL : (getenv('GEMINI_MODEL') ?: 'gemini-3.5-flash-lite');
$apiKey = defined('GEMINI_API_KEY') ? trim((string)GEMINI_API_KEY) : trim((string)getenv('GEMINI_API_KEY'));
$userText = mb_substr($userText, 0, 1000);

// 1. Real Gemini Vision/Text API call when key is configured on the server
if (!empty($apiKey) && function_exists('curl_init')) {
    try {
        $prompt = "You are SafeCity AI civic triage assistant for Patna, India. Analyze the citizen description"
            . ($hasImage ? " and attached photo" : "")
            . ". Respond ONLY with strict JSON (no markdown fences) matching this schema:\n"
            . '{"category":"one of: broken_streetlight, pothole, drainage, waterlogging, damaged_footpath, garbage, other",'
            . '"severity": integer 1-5,'
            . '"title":"short title max 60 chars",'
            . '"improved_description":"clear 2-sentence municipal report description",'
            . '"reason":"brief 1-sentence reason"}'
            . "\nCitizen description: " . ($userText ?: '(no text provided, inspect photo)');

        $parts = [['text' => $prompt]];
        if ($hasImage && $_FILES['photo']['size'] <= 1024 * 1024) {
            $mime = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['photo']['tmp_name']);
            if (in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                $parts[] = [
                    'inline_data' => [
                        'mime_type' => $mime,
                        'data' => base64_encode(file_get_contents($_FILES['photo']['tmp_name']))
                    ]
                ];
            }
        }

        $payload = json_encode([
            'contents' => [['parts' => $parts]],
            'generationConfig' => [
                'responseMimeType' => 'application/json',
                'temperature' => 0.2
            ]
        ]);

        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . urlencode($GEMINI_MODEL) . ':generateContent?key=' . urlencode($apiKey);
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_CONNECTTIMEOUT => 4
        ]);
        $resp = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($resp && $httpCode === 200) {
            $outer = json_decode($resp, true);
            $rawText = $outer['candidates'][0]['content']['parts'][0]['text'] ?? '';
            $rawText = trim(preg_replace('/^```json\s*|\s*```$/i', '', trim($rawText)));
            $parsed = json_decode($rawText, true);

            if (is_array($parsed) && isset($parsed['category'], $parsed['severity'], $parsed['title'])) {
                $cat = in_array($parsed['category'], $VALID_CATS, true) ? $parsed['category'] : 'other';
                $sev = max(1, min(5, (int)$parsed['severity']));
                $title = mb_substr(trim((string)$parsed['title']), 0, 60);
                $desc = trim((string)($parsed['improved_description'] ?? $userText));
                $reason = trim((string)($parsed['reason'] ?? 'Classified by Gemini AI.'));

                jsonResponse([
                    'engine'                => $GEMINI_MODEL,
                    'is_ai_model'           => true,
                    'suggested_category'    => $cat,
                    'suggested_severity'    => $sev,
                    'suggested_title'       => $title,
                    'refined_description'   => $desc,
                    'explanation'           => $reason,
                    'requires_confirmation' => true
                ], 200, 'Gemini AI analysis completed.');
            }
        }
    } catch (Exception $e) {
        error_log('Gemini API fallback triggered: ' . $e->getMessage());
    }
}

// 2. Deterministic Rule-Based Fallback (offline / no API key / timeout)
$lowerText = strtolower($userText);
$detectedCategory = 'other';
$suggestedSeverity = 3;
$matchedKeywords = [];

$categoryKeywords = [
    'broken_streetlight' => ['light', 'lamp', 'dark', 'bulb', 'illumination', 'blackout', 'pole', 'flickering'],
    'pothole'            => ['pothole', 'hole', 'crater', 'asphalt', 'road broken', 'tar', 'bump', 'skid', 'cracked road'],
    'drainage'           => ['drain', 'manhole', 'sewer', 'sewage', 'chamber', 'clogged drain', 'open gutter', 'culvert'],
    'waterlogging'       => ['water', 'flood', 'rain', 'waterlogging', 'puddle', 'submerged', 'water logged', 'stagnant'],
    'damaged_footpath'   => ['footpath', 'sidewalk', 'paver', 'pavement', 'curb', 'walking path', 'pedestrian', 'tiles'],
    'garbage'            => ['garbage', 'trash', 'waste', 'dump', 'bin', 'litter', 'smell', 'stench', 'debris']
];

foreach ($categoryKeywords as $cat => $keywords) {
    foreach ($keywords as $kw) {
        if (str_contains($lowerText, $kw)) {
            $detectedCategory = $cat;
            $matchedKeywords[] = $kw;
            break 2;
        }
    }
}

if (str_contains($lowerText, 'danger') || str_contains($lowerText, 'accident') || str_contains($lowerText, 'severe') || str_contains($lowerText, 'huge') || str_contains($lowerText, 'urgent') || str_contains($lowerText, 'critical') || str_contains($lowerText, 'open manhole')) {
    $suggestedSeverity = 5;
} elseif (str_contains($lowerText, 'deep') || str_contains($lowerText, 'pitch dark') || str_contains($lowerText, 'major') || str_contains($lowerText, 'blocked')) {
    $suggestedSeverity = 4;
} elseif (str_contains($lowerText, 'small') || str_contains($lowerText, 'minor') || str_contains($lowerText, 'slight')) {
    $suggestedSeverity = 2;
}

$categoryTitles = [
    'broken_streetlight' => 'Streetlight Outage Causing Low Night Visibility',
    'pothole'            => 'Road Surface Deterioration / Hazardous Pothole',
    'drainage'           => 'Uncovered or Damaged Stormwater Drainage Chamber',
    'waterlogging'       => 'Severe Water Stagnation Impeding Transit',
    'damaged_footpath'   => 'Damaged Pedestrian Footpath / Curb Stones',
    'garbage'            => 'Solid Waste Accumulation Blocking Public Path',
    'other'              => 'Civic Infrastructure Maintenance Issue'
];

$refinedTitle = mb_substr($categoryTitles[$detectedCategory] ?? 'Civic Infrastructure Concern', 0, 60);
$refinedDescription = !empty($userText)
    ? ucfirst(trim($userText)) . ' This reported condition impairs safe municipal travel. Prompt inspection and repair are requested.'
    : 'Citizen reported an infrastructure defect requiring municipal inspection.';

jsonResponse([
    'engine'                => 'rule_based_civic_heuristic',
    'is_ai_model'           => false,
    'matched_keywords'      => $matchedKeywords,
    'suggested_category'    => $detectedCategory,
    'suggested_severity'    => $suggestedSeverity,
    'suggested_title'       => $refinedTitle,
    'refined_description'   => $refinedDescription,
    'explanation'           => 'Generated by Rule engine (offline). Configure GEMINI_API_KEY on the server to enable live Gemini AI.',
    'requires_confirmation' => true
], 200, 'Rule engine analysis completed.');
