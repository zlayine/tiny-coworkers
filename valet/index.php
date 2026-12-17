<?php
// This folder alone is linked in Valet. No user-provided upstream URLs or headers.
declare(strict_types=1);

header_remove('X-Powered-By');
header('Cache-Control: no-store');
$path = $_SERVER['REQUEST_URI'] ?? '';
$site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'none';
$visit = $path === '/' && ($_SERVER['HTTP_SEC_FETCH_MODE'] ?? '') === 'navigate';
$origin = $_SERVER['HTTP_ORIGIN'] ?? 'http://office.localhost';
$ack = $path === '/ack' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST'
    && $site === 'same-origin' && ($_SERVER['HTTP_ORIGIN'] ?? '') === 'http://office.localhost'
    && preg_match('/^(?:through:)?[a-f0-9]{32}$/D', $_SERVER['HTTP_X_OFFICE_ACK'] ?? '');
if (($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1'
    || ($_SERVER['HTTP_HOST'] ?? '') !== 'office.localhost'
    || (!$ack && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET')
    || (!$visit && ($origin !== 'http://office.localhost' || !in_array($site, ['none', 'same-origin'], true)))) {
    http_response_code(403);
    exit;
}
if (!$ack && !in_array($path, ['/', '/office.js', '/office.css', '/art.js', '/office.svg', '/status'], true)) {
    http_response_code(404);
    exit;
}

$upstream = curl_init('http://127.0.0.1:4182'.$path);
curl_setopt_array($upstream, [
    CURLOPT_PROXY => '',
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT_MS => 3000,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HEADERFUNCTION => static function ($handle, string $line): int {
        if (preg_match('/^(Content-Type|X-Office-Revision|X-Office-Update|Content-Security-Policy|Cross-Origin-Resource-Policy|Referrer-Policy|X-Content-Type-Options):/i', $line)) {
            header(trim($line));
        }
        return strlen($line);
    },
]);
if ($ack) {
    curl_setopt_array($upstream, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => '',
        CURLOPT_HTTPHEADER => [
            'Origin: http://127.0.0.1:4182',
            'Sec-Fetch-Site: same-origin',
            'X-Office-Ack: '.$_SERVER['HTTP_X_OFFICE_ACK'],
        ],
    ]);
}
$body = curl_exec($upstream);
http_response_code($body === false ? 503 : curl_getinfo($upstream, CURLINFO_RESPONSE_CODE));
if ($body !== false) {
    echo $body;
}
