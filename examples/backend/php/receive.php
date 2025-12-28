<?php

// 1. CORS Headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// 2. Handle Preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$rawData = '';

// 3. Extract data based on request method
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Handle 'image' send_type
    if (isset($_GET['data'])) {
        $rawData = $_GET['data'];
    } else {
        http_response_code(400);
        echo "Missing 'data' parameter";
        exit;
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Handle 'ajax' or 'beacon' send_type
    $rawData = file_get_contents('php://input');
} else {
    http_response_code(405);
    echo "Method not supported";
    exit;
}

// 4. Parse and Process Data
$event = json_decode($rawData, true);

if (json_last_error() !== JSON_ERROR_NONE) {
    // Log invalid JSON
    error_log("Invalid JSON received: " . $rawData);
} else {
    // For demonstration: write to a local file
    $logEntry = date('Y-m-d H:i:s') . " " . json_encode($event) . PHP_EOL;
    file_put_contents('events.log', $logEntry, FILE_APPEND);
}

// 5. Response
http_response_code(200);
echo "success";
?>
