<?php
$file = 'C:\Users\Fatima la plus belle\Desktop\Licence 3\soutenance\plateforme-notes\src\app\pages\espace-admin\espace-admin.html';
$html = file_get_contents($file);
$html = str_replace(
    '<span class="sidebar-icone">???</span> R' . "\xef\xbf\xbd" . 'clamations',
    '<span class="sidebar-icone">🛡️</span> R&eacute;clamations',
    $html
);
// fallback: remplacer toute la ligne
$html = preg_replace(
    '/<span class="sidebar-icone">[^<]*<\/span> R[^<\n]*clamations/',
    '<span class="sidebar-icone">🛡️</span> Réclamations',
    $html
);
file_put_contents($file, $html);
echo "OK\n";
