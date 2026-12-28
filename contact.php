<?php
/* Reçoit le formulaire de contact et l'envoie par e-mail à Alex. Rien n'est enregistré sur le site. */
declare(strict_types=1);

const DESTINATAIRE = 'alex.lorcery@gmail.com';
const EXPEDITEUR   = 'contact@alexcoachrun.fr';

$json = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

function repondre(int $code, bool $ok, string $texte, bool $json): void {
    http_response_code($code);
    header('Cache-Control: no-store');
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $texte], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Contact · Alex Coach Run</title><body style="font:18px/1.6 system-ui;max-width:32em;margin:12vh auto;padding:0 24px;background:#FBF7EF;color:#1A2A21"><p>'
            . htmlspecialchars($texte, ENT_QUOTES, 'UTF-8') . '</p><p><a href="index.html">Retour au site</a></p></body></html>';
    }
    exit;
}

function champ(string $nom, int $max, bool $ligne = true): string {
    $v = $_POST[$nom] ?? '';
    if (!is_string($v)) return '';
    $v = (string) preg_replace($ligne ? '/[\x00-\x1F\x7F]+/' : '/[\x00-\x08\x0B-\x1F\x7F]+/', ' ', str_replace("\r\n", "\n", $v));
    $v = trim($v);
    return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

function envoyer(string $a, string $sujet, string $corps, string $repondreA): bool {
    $entetes = implode("\r\n", [
        'From: Alex Coach Run <' . EXPEDITEUR . '>',
        'Reply-To: ' . $repondreA,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ]);
    return @mail($a, '=?UTF-8?B?' . base64_encode($sujet) . '?=', chunk_split(base64_encode($corps)), $entetes);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') repondre(405, false, 'Cette page sert uniquement au formulaire de contact.', $json);

/* Pièges à robots : champ invisible rempli, ou formulaire envoyé en moins de 2 secondes. */
if (champ('site', 100) !== '' || (isset($_POST['delai']) && (int) $_POST['delai'] < 2)) {
    repondre(400, false, "Le message n'a pas pu être envoyé. Écris-moi à " . EXPEDITEUR . '.', $json);
}

$objets = [
    'decouverte' => 'Appel découverte', 'janvier' => 'Offre de janvier', 'essentielle' => 'Formule Essentielle',
    'premium' => 'Formule Premium', 'performance' => 'Formule Performance', 'prepa' => 'Préparer une course',
    'groupe' => 'Événement ou groupe', 'autre' => 'Question',
];
$nom     = champ('nom', 80);
$email   = champ('email', 160);
$message = champ('message', 4000, false);
$cle     = champ('objet', 20);
$objet   = $objets[$cle] ?? 'Question';

/* Plan 10 km offert : un e-mail au coureur avec le lien, un e-mail à Alex. */
if (champ('type', 10) === 'plan') {
    if ($nom === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) repondre(422, false, 'Il manque ton prénom ou une adresse e-mail valide.', $json);
    $accord = champ('contact_ok', 3) === 'oui' ? 'oui' : 'non';
    $vma = (float) champ('vma', 6);
    $lien = 'https://alexcoachrun.fr/plan-10-km.html' . ($vma >= 8 && $vma <= 25 ? '?vma=' . round($vma, 1) : '');
    envoyer(DESTINATAIRE, "Site : plan 10 km demandé par $nom", "Prénom : $nom\nE-mail : $email\nAccepte d'être recontacté au sujet du coaching : $accord", $email);
    $ok = envoyer($email, 'Ton plan 10 km sur 4 semaines', "Salut,\n\nVoici ton plan 10 km sur 4 semaines :\n$lien\n\nVérifie ta VMA en haut de la page : toutes les allures en dépendent.\n\nSi tu as une question, réponds à cet e-mail.\n\nBonne prépa,\nAlex\nAlex Coach Run · alexcoachrun.fr\n\n--\nTu reçois cet e-mail parce que ton adresse a été saisie sur alexcoachrun.fr. Si ce n'est pas toi, ignore-le.", EXPEDITEUR);
    repondre($ok ? 200 : 500, $ok, $ok ? 'Ton plan est parti par e-mail.' : "L'e-mail n'est pas parti, mais ton plan est ici : $lien", $json);
}

if ($nom === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    repondre(422, false, 'Il manque ton prénom, ton message ou une adresse e-mail valide.', $json);
}

$corps = "Nom : $nom\nE-mail : $email\nDemande : $objet\n\n$message\n\n--\nEnvoyé depuis le formulaire de alexcoachrun.fr. Réponds directement à cet e-mail.";
if (envoyer(DESTINATAIRE, "Site : $objet, $nom", $corps, $email)) {
    repondre(200, true, "C'est envoyé. Je te réponds sous 48 h.", $json);
}
repondre(500, false, "Le message n'a pas pu être envoyé. Écris-moi à " . EXPEDITEUR . '.', $json);
