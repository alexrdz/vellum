<?php
/**
 * Page Snapshot API Endpoint (Text-Optimized)
 *
 * Usage: GET /api.php?url=https://example.com
 */

header('Content-Type: application/json; charset=utf-8');
// Optional: Allow CORS if hosting separately or strictly
header('Access-Control-Allow-Origin: *');

function sendError($message, $code = 400) {
    http_response_code($code);
    echo json_encode(['error' => true, 'message' => $message]);
    exit;
}

if (!isset($_GET['url'])) {
    sendError("Missing 'url' parameter.");
}

$url = filter_var($_GET['url'], FILTER_SANITIZE_URL);

if (!filter_var($url, FILTER_VALIDATE_URL)) {
    sendError("Invalid URL format provided.");
}

// Initialize cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (compatible; EditorialReader/1.0)');
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
// Note: For production, you should get a valid cacert.pem and set this to true
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

$html = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($html === false) sendError("Fetch failed: " . $curlError, 500);
if ($httpCode >= 400) sendError("HTTP Error: " . $httpCode, $httpCode);

// Parse HTML
libxml_use_internal_errors(true);
$dom = new DOMDocument();
// Hack to load UTF-8 correctly
$dom->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
libxml_clear_errors();

$xpath = new DOMXPath($dom);

// 1. Extract Metadata
$title = '';
$nodes = $xpath->query('//title');
if ($nodes->length > 0) $title = $nodes->item(0)->textContent;

// 2. Clean Junk Tags
$junkTags = ['script', 'style', 'noscript', 'iframe', 'header', 'footer', 'nav', 'svg', 'object', 'embed', 'form', 'aside', 'ads', 'button', 'link'];
foreach ($junkTags as $tag) {
    $nodes = $xpath->query('//' . $tag);
    foreach ($nodes as $node) {
        $node->parentNode->removeChild($node);
    }
}

// 3. Structure Preservation (The Fix)
// Instead of flattening everything, we inject newlines into the DOM before text extraction.

// A. Convert <br> to newlines
$brs = $xpath->query('//br');
foreach ($brs as $br) {
    $textNode = $dom->createTextNode("\n");
    $br->parentNode->replaceChild($textNode, $br);
}

// B. Append double newlines to block elements
// We focus on paragraphs and headers to create distinct blocks of text.
$blockTags = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'li', 'blockquote', 'section', 'article'];
foreach ($blockTags as $tag) {
    $nodes = $xpath->query('//' . $tag);
    foreach ($nodes as $node) {
        // Append \n\n to the end of the element's content
        $node->appendChild($dom->createTextNode("\n\n"));
    }
}

// 4. Extract & Format Body
$bodyNodes = $xpath->query('//body');
$bodyText = '';

if ($bodyNodes->length > 0) {
    // Get text with our injected newlines
    $rawText = $bodyNodes->item(0)->textContent;

    // Clean up whitespace:
    // 1. Replace horizontal whitespace (tabs, spaces) with single space
    $cleanText = preg_replace('/[ \t\r]+/', ' ', $rawText);

    // 2. Reduce 3+ newlines to 2 (keeps paragraphs distinct but removes huge gaps)
    $cleanText = preg_replace('/\n\s*\n\s*\n/', "\n\n", $cleanText);

    // 3. Trim edges
    $bodyText = trim($cleanText);
}

// Fallback: If body extraction resulted in empty string (rare), try crude paragraph extraction
if (empty($bodyText)) {
    $pNodes = $xpath->query('//p');
    foreach ($pNodes as $p) {
        $bodyText .= trim($p->textContent) . "\n\n";
    }
    $bodyText = trim($bodyText);
}

echo json_encode([
    'error' => false,
    'data' => [
        'url' => $url,
        'title' => trim($title),
        'text_content' => $bodyText,
        'word_count' => str_word_count($bodyText)
    ]
], JSON_UNESCAPED_UNICODE);
?>
