<?php
/**
 * 佳栋成长乐园 · 勋章同步 + 最简注册
 * 单文件：家长端上报/注册/登录 + 老师端后台
 *
 * 部署：
 *   1. report.php 和 data/ 目录一起放到 daguai.net/ljd/ 下
 *   2. data/ 目录要可写（Windows 给 IIS_IUSRS「修改」权限）
 *   3. 改下面的 admin_key
 *
 * 家长端：POST act=push / reg / login / chpass
 * 老师端：GET  report.php?act=list&key=密码
 * 导出：  GET  report.php?act=csv&key=密码
 * 体检：  GET  report.php?act=ping
 */

/* ============ 配置 ============ */
$CFG = array(
    'admin_key' => 'ljd-CHANGE-THIS-2026-x7k2',
    'db'        => __DIR__ . '/data/ljd.sqlite',
    'rate_sec'  => 15,        // 同一孩子多少秒内重复上报忽略
    'max_body'  => 131072,    // 请求体上限
    'total'     => 51,        // 全部游戏数
    'fail_max'  => 5,         // 密码错几次锁
    'fail_sec'  => 600,       // 锁多久（秒）
    'cats'      => array('observe', 'memory', 'attention', 'hearing', 'judge', 'react', 'logic'),
);

/* ============ 基础 ============ */
date_default_timezone_set('Asia/Shanghai');

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('X-Content-Type-Options: nosniff');

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function out_json($code, $arr)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($arr, JSON_UNESCAPED_UNICODE);
    exit;
}

function db($cfg)
{
    static $pdo = null;
    if ($pdo) return $pdo;

    $dir = dirname($cfg['db']);
    if (!is_dir($dir)) @mkdir($dir, 0755, true);

    $pdo = new PDO('sqlite:' . $cfg['db']);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('PRAGMA journal_mode=WAL');

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS kids (
            code     TEXT PRIMARY KEY,
            name     TEXT NOT NULL DEFAULT '',
            age      TEXT NOT NULL DEFAULT '',
            played   INTEGER NOT NULL DEFAULT 0,
            times    INTEGER NOT NULL DEFAULT 0,
            cats     INTEGER NOT NULL DEFAULT 0,
            total    INTEGER NOT NULL DEFAULT 51,
            detail   TEXT NOT NULL DEFAULT '[]',
            first_ts INTEGER NOT NULL DEFAULT 0,
            updated  INTEGER NOT NULL DEFAULT 0,
            ip       TEXT NOT NULL DEFAULT ''
        )"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            name       TEXT PRIMARY KEY,
            pass       TEXT NOT NULL,
            code       TEXT NOT NULL UNIQUE,
            created    INTEGER NOT NULL DEFAULT 0,
            last_login INTEGER NOT NULL DEFAULT 0,
            fail       INTEGER NOT NULL DEFAULT 0,
            fail_ts    INTEGER NOT NULL DEFAULT 0
        )"
    );
    return $pdo;
}

function clip($s, $n)
{
    $s = (string)$s;
    if (function_exists('mb_substr')) return mb_substr($s, 0, $n, 'UTF-8');
    return substr($s, 0, $n);
}

function client_ip()
{
    $k = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
    return clip($k, 45);
}

function rel_time($ts)
{
    if (!$ts) return '—';
    $d = time() - $ts;
    if ($d < 60)         return '刚刚';
    if ($d < 3600)       return floor($d / 60) . ' 分钟前';
    if ($d < 86400)      return floor($d / 3600) . ' 小时前';
    if ($d < 86400 * 2)  return '昨天';
    if ($d < 86400 * 30) return floor($d / 86400) . ' 天前';
    return date('Y-m-d', $ts);
}

/* 生成孩子码：6 位，去掉 0/O/1/I 这类容易看错的 */
function gen_code($pdo)
{
    $abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    $n = strlen($abc);
    for ($i = 0; $i < 30; $i++) {
        $c = '';
        $rnd = function_exists('openssl_random_pseudo_bytes') ? openssl_random_pseudo_bytes(6) : null;
        for ($j = 0; $j < 6; $j++) {
            $v = $rnd ? ord($rnd[$j]) : mt_rand(0, 255);
            $c .= $abc[$v % $n];
        }
        $st = $pdo->prepare('SELECT 1 FROM users WHERE code = ?');
        $st->execute(array($c));
        if (!$st->fetchColumn()) return $c;
    }
    return strtoupper(substr(md5(uniqid('', true) . mt_rand()), 0, 6));
}

/* 前端 detail → 干净结构 */
function norm_detail($src, $cfg)
{
    $out = array();
    $seen = array();
    if (!is_array($src)) return $out;

    foreach ($src as $r) {
        if (!is_array($r)) continue;
        $id = clip(isset($r['id']) ? $r['id'] : '', 40);
        if ($id === '' || isset($seen[$id])) continue;
        $seen[$id] = 1;

        $cat = (string)(isset($r['cat']) ? $r['cat'] : '');
        if (!in_array($cat, $cfg['cats'], true)) $cat = 'other';

        $n = isset($r['n']) ? (int)$r['n'] : 0;
        if ($n < 0) $n = 0;
        if ($n > 9999) $n = 9999;

        $best = null;
        if (isset($r['best']) && $r['best'] !== '' && $r['best'] !== null && is_numeric($r['best'])) {
            $best = 0 + $r['best'];
        }

        $mode = (isset($r['mode']) && $r['mode'] === 'min') ? 'min' : 'max';

        $out[] = array(
            'id'   => $id,
            'name' => clip(isset($r['name']) ? $r['name'] : '', 30),
            'cat'  => $cat,
            'mode' => $mode,
            'best' => $best,
            'n'    => $n,
            't'    => isset($r['t']) ? (int)$r['t'] : 0,
        );
        if (count($out) >= 200) break;
    }
    return $out;
}

/* 合并两份明细：局数/时间取大，成绩按 min 或 max 取优 */
function merge_detail($old, $new)
{
    $map = array();
    if (is_array($old)) {
        foreach ($old as $r) {
            if (isset($r['id'])) $map[$r['id']] = $r;
        }
    }
    foreach ($new as $r) {
        $id = $r['id'];
        if (!isset($map[$id])) { $map[$id] = $r; continue; }

        $o = $map[$id];
        $on = isset($o['n']) ? (int)$o['n'] : 0;
        $ot = isset($o['t']) ? (int)$o['t'] : 0;
        if ((int)$r['n'] > $on) $o['n'] = (int)$r['n'];
        if ((int)$r['t'] > $ot) $o['t'] = (int)$r['t'];

        if ($r['best'] !== null) {
            if (!isset($o['best']) || $o['best'] === null) {
                $o['best'] = $r['best'];
            } else {
                $m = (isset($r['mode']) && $r['mode'] === 'min') ? 'min' : 'max';
                if ($m === 'min' ? ($r['best'] < $o['best']) : ($r['best'] > $o['best'])) {
                    $o['best'] = $r['best'];
                }
            }
        }
        if (isset($r['name']) && $r['name'] !== '') $o['name'] = $r['name'];
        $map[$id] = $o;
    }
    return array_values($map);
}

function tally($detail)
{
    $times = 0;
    $cats = array();
    foreach ($detail as $r) {
        $times += isset($r['n']) ? (int)$r['n'] : 0;
        $c = isset($r['cat']) ? $r['cat'] : 'other';
        if ($c !== 'other') $cats[$c] = 1;
    }
    return array('played' => count($detail), 'times' => $times, 'cats' => count($cats));
}

function read_body($cfg)
{
    $raw = file_get_contents('php://input', false, null, 0, $cfg['max_body']);
    $d = json_decode((string)$raw, true);
    return is_array($d) ? $d : null;
}

$act = isset($_GET['act']) ? (string)$_GET['act'] : '';

/* ============ 注册 ============ */
if ($act === 'reg') {

    if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
        out_json(405, array('ok' => false, 'err' => 'post only'));
    }
    $d = read_body($CFG);
    if (!$d) out_json(400, array('ok' => false, 'err' => 'bad json'));

    $name = trim(clip(isset($d['name']) ? $d['name'] : '', 12));
    $pass = (string)(isset($d['pass']) ? $d['pass'] : '');

    if ($name === '' || preg_match('/[\x00-\x1F]/', $name)) {
        out_json(400, array('ok' => false, 'err' => 'bad_name', 'msg' => '昵称不能空'));
    }
    if (strlen($pass) < 4 || strlen($pass) > 32) {
        out_json(400, array('ok' => false, 'err' => 'bad_pass', 'msg' => '密码 4–32 位'));
    }

    $pdo = db($CFG);

    $st = $pdo->prepare('SELECT 1 FROM users WHERE name = ?');
    $st->execute(array($name));
    if ($st->fetchColumn()) {
        out_json(409, array('ok' => false, 'err' => 'name_taken', 'msg' => '这个名字已经有人用了'));
    }

    $code = gen_code($pdo);
    $now = time();
    $st = $pdo->prepare('INSERT INTO users (name, pass, code, created, last_login) VALUES (?, ?, ?, ?, ?)');
    $st->execute(array($name, password_hash($pass, PASSWORD_DEFAULT), $code, $now, $now));

    // 注册前的设备记录并到账号下，然后删掉旧的设备码，免得后台出现两条
    $from = strtoupper((string)preg_replace('/[^A-Za-z0-9]/', '', isset($d['from']) ? $d['from'] : ''));
    if ($from !== '' && preg_match('/^[A-Z0-9]{4,12}$/', $from) && $from !== $code) {
        $st = $pdo->prepare('SELECT 1 FROM users WHERE code = ?');
        $st->execute(array($from));
        if (!$st->fetchColumn()) {
            $st = $pdo->prepare('SELECT detail, first_ts FROM kids WHERE code = ?');
            $st->execute(array($from));
            $old = $st->fetch(PDO::FETCH_ASSOC);
            if ($old) {
                $det = json_decode((string)$old['detail'], true);
                if (is_array($det) && $det) {
                    $new = norm_detail(isset($d['detail']) ? $d['detail'] : array(), $CFG);
                    $merged = merge_detail($det, $new);
                    $t = tally($merged);
                    $st2 = $pdo->prepare(
                        'INSERT INTO kids (code, name, age, played, times, cats, total, detail, first_ts, updated, ip)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                    );
                    $st2->execute(array(
                        $code, $name, '', $t['played'], $t['times'], $t['cats'], (int)$CFG['total'],
                        json_encode($merged, JSON_UNESCAPED_UNICODE),
                        (int)$old['first_ts'] ? (int)$old['first_ts'] : $now, $now, client_ip()
                    ));
                }
                $pdo->prepare('DELETE FROM kids WHERE code = ?')->execute(array($from));
            }
        }
    }

    out_json(200, array('ok' => true, 'name' => $name, 'code' => $code));
}

/* ============ 登录 ============ */
if ($act === 'login') {

    if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
        out_json(405, array('ok' => false, 'err' => 'post only'));
    }
    $d = read_body($CFG);
    if (!$d) out_json(400, array('ok' => false, 'err' => 'bad json'));

    $name = trim(clip(isset($d['name']) ? $d['name'] : '', 12));
    $pass = (string)(isset($d['pass']) ? $d['pass'] : '');
    if ($name === '' || $pass === '') {
        out_json(400, array('ok' => false, 'err' => 'empty', 'msg' => '昵称和密码都要填'));
    }

    $pdo = db($CFG);
    $st = $pdo->prepare('SELECT * FROM users WHERE name = ?');
    $st->execute(array($name));
    $u = $st->fetch(PDO::FETCH_ASSOC);

    if (!$u) {
        out_json(404, array('ok' => false, 'err' => 'no_user', 'msg' => '没有这个昵称，先注册一个'));
    }

    $now = time();
    $fail = (int)$u['fail'];
    $failTs = (int)$u['fail_ts'];
    if ($fail >= $CFG['fail_max'] && $now - $failTs < $CFG['fail_sec']) {
        $left = ceil(($CFG['fail_sec'] - ($now - $failTs)) / 60);
        out_json(429, array('ok' => false, 'err' => 'locked', 'msg' => '密码错太多次，' . $left . ' 分钟后再试'));
    }

    if (!password_verify($pass, $u['pass'])) {
        if ($now - $failTs > $CFG['fail_sec']) $fail = 0;
        $st = $pdo->prepare('UPDATE users SET fail = ?, fail_ts = ? WHERE name = ?');
        $st->execute(array($fail + 1, $now, $name));
        out_json(401, array('ok' => false, 'err' => 'bad_pass', 'msg' => '密码不对'));
    }

    $st = $pdo->prepare('UPDATE users SET fail = 0, fail_ts = 0, last_login = ? WHERE name = ?');
    $st->execute(array($now, $name));

    out_json(200, array('ok' => true, 'name' => $u['name'], 'code' => $u['code']));
}

/* ============ 改密码 ============ */
if ($act === 'chpass') {

    if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
        out_json(405, array('ok' => false, 'err' => 'post only'));
    }
    $d = read_body($CFG);
    if (!$d) out_json(400, array('ok' => false, 'err' => 'bad json'));

    $name = trim(clip(isset($d['name']) ? $d['name'] : '', 12));
    $old  = (string)(isset($d['old']) ? $d['old'] : '');
    $new  = (string)(isset($d['pass']) ? $d['pass'] : '');

    if (strlen($new) < 4 || strlen($new) > 32) {
        out_json(400, array('ok' => false, 'err' => 'bad_pass', 'msg' => '新密码 4–32 位'));
    }

    $pdo = db($CFG);
    $st = $pdo->prepare('SELECT * FROM users WHERE name = ?');
    $st->execute(array($name));
    $u = $st->fetch(PDO::FETCH_ASSOC);
    if (!$u || !password_verify($old, $u['pass'])) {
        out_json(401, array('ok' => false, 'err' => 'bad_pass', 'msg' => '原密码不对'));
    }
    $st = $pdo->prepare('UPDATE users SET pass = ? WHERE name = ?');
    $st->execute(array(password_hash($new, PASSWORD_DEFAULT), $name));

    out_json(200, array('ok' => true));
}

/* ============ 家长端上报 ============ */
if ($act === 'push') {

    if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
        out_json(405, array('ok' => false, 'err' => 'post only'));
    }
    $d = read_body($CFG);
    if (!$d) out_json(400, array('ok' => false, 'err' => 'bad json'));

    $code = strtoupper((string)preg_replace('/[^A-Za-z0-9]/', '', isset($d['code']) ? $d['code'] : ''));
    if (!preg_match('/^[A-Z0-9]{4,12}$/', $code)) {
        out_json(400, array('ok' => false, 'err' => 'bad code'));
    }

    $name = clip(trim((string)(isset($d['name']) ? $d['name'] : '')), 20);
    $age  = clip(trim((string)(isset($d['age']) ? $d['age'] : '')), 10);
    $new  = norm_detail(isset($d['detail']) ? $d['detail'] : array(), $CFG);

    $pdo = db($CFG);
    $now = time();

    $st = $pdo->prepare('SELECT updated, detail, first_ts, name, age FROM kids WHERE code = ?');
    $st->execute(array($code));
    $row = $st->fetch(PDO::FETCH_ASSOC);

    $prev = $row ? (int)$row['updated'] : 0;
    if ($prev && $now - $prev < $CFG['rate_sec']) {
        out_json(200, array('ok' => true, 'skip' => 1, 'n' => $prev));
    }

    $old = array();
    if ($row) {
        $tmp = json_decode((string)$row['detail'], true);
        if (is_array($tmp)) $old = $tmp;
        if ($name === '' && isset($row['name'])) $name = (string)$row['name'];
        if ($age === '' && isset($row['age'])) $age = (string)$row['age'];
    }

    $merged = merge_detail($old, $new);
    $t = tally($merged);

    $st = $pdo->prepare(
        'INSERT INTO kids (code, name, age, played, times, cats, total, detail, first_ts, updated, ip)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET
            name   = CASE WHEN excluded.name <> \'\' THEN excluded.name ELSE kids.name END,
            age    = CASE WHEN excluded.age  <> \'\' THEN excluded.age  ELSE kids.age  END,
            played = excluded.played,
            times  = excluded.times,
            cats   = excluded.cats,
            total  = excluded.total,
            detail = excluded.detail,
            updated= excluded.updated,
            ip     = excluded.ip'
    );
    $st->execute(array(
        $code, $name, $age, $t['played'], $t['times'], $t['cats'], (int)$CFG['total'],
        json_encode($merged, JSON_UNESCAPED_UNICODE),
        $prev ? $prev : $now, $now, client_ip()
    ));

    out_json(200, array('ok' => true, 'played' => $t['played'], 'times' => $t['times']));
}

/* ============ 体检 ============ */
if ($act === 'ping') {
    $pdo = db($CFG);
    $n = (int)$pdo->query('SELECT COUNT(*) FROM kids')->fetchColumn();
    $u = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    out_json(200, array('ok' => true, 'kids' => $n, 'users' => $u, 'time' => date('Y-m-d H:i:s')));
}

/* ============ 老师端（以下全部需要密码） ============ */
$key = isset($_GET['key']) ? (string)$_GET['key'] : '';
if (!hash_equals((string)$CFG['admin_key'], $key)) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    echo '<meta charset="utf-8"><div style="font:16px/1.8 -apple-system,sans-serif;padding:40px;text-align:center;color:#333">密码不对。<br><span style="color:#888;font-size:13px">地址后面的 key= 要跟 report.php 里 admin_key 完全一致</span></div>';
    exit;
}

if ($act === 'del') {
    $pdo = db($CFG);
    $c = strtoupper((string)preg_replace('/[^A-Za-z0-9]/', '', isset($_GET['code']) ? $_GET['code'] : ''));
    $pdo->prepare('DELETE FROM kids WHERE code = ?')->execute(array($c));
    header('Location: report.php?act=list&key=' . urlencode($key));
    exit;
}

/* 重置密码：生成一个临时密码，老师发给家长 */
if ($act === 'reset') {
    $pdo = db($CFG);
    $nm = trim(clip(isset($_GET['name']) ? $_GET['name'] : '', 12));
    $st = $pdo->prepare('SELECT name, code FROM users WHERE name = ?');
    $st->execute(array($nm));
    $u = $st->fetch(PDO::FETCH_ASSOC);

    if (!$u) {
        header('Location: report.php?act=list&key=' . urlencode($key));
        exit;
    }

    $tmp = 'jd' . sprintf('%04d', mt_rand(0, 9999));
    $pdo->prepare('UPDATE users SET pass = ?, fail = 0, fail_ts = 0 WHERE name = ?')
        ->execute(array(password_hash($tmp, PASSWORD_DEFAULT), $nm));

    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width,initial-scale=1"><title>重置密码</title>'
        . '<style>body{margin:0;background:#F4F7FF;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;'
        . 'display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px}'
        . '.b{background:#fff;border-radius:20px;padding:28px 24px;max-width:360px;width:100%;'
        . 'box-shadow:0 20px 50px -30px rgba(21,32,55,.6);text-align:center}'
        . 'h1{font-size:17px;margin:0 0 6px}p{font-size:13px;color:#5A6B85;line-height:1.7;margin:0 0 18px}'
        . '.p{font:800 30px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;color:#2D7FF9;'
        . 'background:#EAF2FF;border-radius:14px;padding:16px;margin-bottom:16px;user-select:all}'
        . 'a{display:block;padding:13px;border-radius:13px;background:#2D7FF9;color:#fff;text-decoration:none;'
        . 'font-size:14px;font-weight:800}</style></head><body><div class="b">'
        . '<h1>' . htmlspecialchars($u['name'], ENT_QUOTES, 'UTF-8') . ' 的新密码</h1>'
        . '<p>发给孩子家长，让他用这个登录，登录后可以自己改</p>'
        . '<div class="p">' . htmlspecialchars($tmp, ENT_QUOTES, 'UTF-8') . '</div>'
        . '<a href="report.php?act=list&key=' . urlencode($key) . '">回后台</a>'
        . '</div></body></html>';
    exit;
}

if ($act === 'csv') {
    $pdo = db($CFG);
    $rows = $pdo->query(
        'SELECT k.*, u.name AS acc FROM kids k LEFT JOIN users u ON u.code = k.code ORDER BY k.updated DESC'
    )->fetchAll(PDO::FETCH_ASSOC);

    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="mingzhang-' . date('Ymd-Hi') . '.csv"');
    echo "\xEF\xBB\xBF";
    $o = fopen('php://output', 'w');
    fputcsv($o, array('账号', '孩子码', '名字', '年龄', '勋章', '总数', '练习次数', '覆盖能力', '首次', '最后更新'));
    foreach ($rows as $r) {
        fputcsv($o, array(
            $r['acc'] !== null ? $r['acc'] : '游客',
            $r['code'], $r['name'], $r['age'],
            $r['played'], $r['total'], $r['times'], $r['cats'],
            $r['first_ts'] ? date('Y-m-d H:i', (int)$r['first_ts']) : '',
            $r['updated'] ? date('Y-m-d H:i', (int)$r['updated']) : '',
        ));
    }
    fclose($o);
    exit;
}
?>
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>勋章后台 · 佳栋成长乐园</title>
<style>
  :root{--ink:#152037;--ink2:#5A6B85;--ink3:#8A97AC;--line:rgba(21,32,55,.09);--blue:#2D7FF9;--green:#22B573;--amber:#F2A21B;--red:#F2503C}
  *{box-sizing:border-box}
  body{margin:0;background:#F4F7FF;color:var(--ink);
    font-family:"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif;
    -webkit-font-smoothing:antialiased}
  .wrap{max-width:860px;margin:0 auto;padding:18px 14px 60px}
  header{display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap}
  header h1{margin:0;font-size:19px;font-weight:900;letter-spacing:-.02em}
  header .k{margin-left:auto;font-size:11.5px;color:var(--ink3)}
  .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:14px}
  .c{background:#fff;border:1px solid var(--line);border-radius:15px;padding:13px 10px;text-align:center}
  .c b{display:block;font-size:22px;font-weight:900;letter-spacing:-.03em}
  .c span{display:block;margin-top:3px;font-size:11px;color:var(--ink3);font-weight:700}
  .c.amber b{color:var(--amber)}
  .c.green b{color:var(--green)}
  .bar{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
  .bar input{flex:1;min-width:140px;padding:10px 13px;border-radius:11px;border:1px solid var(--line);
    background:#fff;font-size:13.5px;font-family:inherit;outline:none;font-weight:600}
  .bar input:focus{border-color:rgba(45,127,249,.5)}
  .bar a{padding:10px 14px;border-radius:11px;background:#fff;border:1px solid var(--line);
    font-size:12.5px;font-weight:800;color:var(--ink2);text-decoration:none;white-space:nowrap}
  .bar a.on{background:var(--blue);border-color:var(--blue);color:#fff}
  .list{display:flex;flex-direction:column;gap:8px}
  .row{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
  .row.stale{border-color:rgba(242,160,27,.5);background:#FFFDF7}
  .r1{display:flex;align-items:center;gap:10px;padding:13px 14px;cursor:pointer;flex-wrap:wrap}
  .who{flex:1;min-width:0}
  .who b{font-size:14.5px;font-weight:900}
  .who i{font-style:normal;font-size:11.5px;color:var(--ink3);font-weight:700;margin-left:6px}
  .who s{display:block;text-decoration:none;font-size:11px;color:var(--ink3);font-weight:700;margin-top:2px;
    font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em}
  .tag{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:6px;margin-left:6px;vertical-align:2px}
  .tag.acc{background:#EAF2FF;color:#1F5FB8}
  .tag.guest{background:#F1F4FA;color:#8A97AC}
  .num{text-align:center;min-width:62px}
  .num b{display:block;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
  .num > span{display:block;font-size:10px;color:var(--ink3);font-weight:700}
  .tm{font-size:11px;color:var(--ink3);font-weight:700;min-width:56px;text-align:right}
  .tm.warn{color:var(--amber)}
  .pbar{height:4px;background:#EEF2FA}
  .pbar i{display:block;height:100%;background:var(--blue)}
  .det{display:none;padding:4px 14px 14px;border-top:1px dashed var(--line)}
  .row.open .det{display:block}
  .grp{margin-top:11px}
  .grp h3{margin:0 0 5px;font-size:11.5px;font-weight:800;color:var(--ink2)}
  .grp p{margin:0;font-size:12px;line-height:1.9;color:var(--ink2)}
  .grp p b{color:#0B8A55;font-weight:800}
  .foot2{margin-top:14px;font-size:11px;color:var(--ink3);display:flex;gap:14px;flex-wrap:wrap;align-items:center}
  .foot2 a{color:var(--ink2);font-weight:800;text-decoration:none}
  .foot2 a.warn{color:#F2503C}
  .empty{background:#fff;border:1px dashed var(--line);border-radius:14px;padding:40px 20px;text-align:center;
    color:var(--ink3);font-size:13px;line-height:1.9}
  .empty code{background:#EEF2FA;padding:2px 6px;border-radius:5px;font-size:12px}
  @media (max-width:480px){
    .cards{grid-template-columns:repeat(2,1fr)}
    .num{min-width:52px}
    .tm{display:none}
    .bar input{flex:1 1 100%}
    .bar a{flex:1 1 0;text-align:center;padding:10px 6px}
  }
</style>
</head>
<body>
<?php
$pdo = db($CFG);
$rows = $pdo->query(
    'SELECT k.*, u.name AS acc, u.created AS ucreated FROM kids k LEFT JOIN users u ON u.code = k.code ORDER BY k.updated DESC'
)->fetchAll(PDO::FETCH_ASSOC);

$now = time();
$today0 = strtotime('today');
$n = count($rows);
$active = 0;
$stale = 0;
$totalPlayed = 0;
$accN = 0;
foreach ($rows as $r) {
    if ((int)$r['updated'] >= $today0) $active++;
    if ((int)$r['updated'] < $now - 86400 * 7) $stale++;
    $totalPlayed += (int)$r['played'];
    if ($r['acc'] !== null) $accN++;
}
$avg = $n ? round($totalPlayed / $n, 1) : 0;
$sort = isset($_GET['sort']) ? (string)$_GET['sort'] : 'new';

$list = $rows;
if ($sort === 'stale') {
    usort($list, function ($a, $b) { return (int)$a['updated'] - (int)$b['updated']; });
} elseif ($sort === 'badge') {
    usort($list, function ($a, $b) { return (int)$b['played'] - (int)$a['played']; });
} elseif ($sort === 'acc') {
    usort($list, function ($a, $b) {
        $x = $a['acc'] === null ? 1 : 0;
        $y = $b['acc'] === null ? 1 : 0;
        if ($x !== $y) return $x - $y;
        return (int)$b['updated'] - (int)$a['updated'];
    });
}

$CATS = array(
    'observe' => '观察力', 'memory' => '记忆力', 'attention' => '注意力',
    'hearing' => '听力', 'judge' => '判断力', 'react' => '反应速度',
    'logic' => '逻辑分析', 'other' => '其他',
);
?>
<div class="wrap">
  <header>
    <h1>勋章后台</h1>
    <span class="k"><?php echo date('Y-m-d H:i'); ?></span>
  </header>

  <div class="cards">
    <div class="c"><b><?php echo $n; ?></b><span><?php echo $accN; ?> 个注册</span></div>
    <div class="c green"><b><?php echo $active; ?></b><span>今天玩过</span></div>
    <div class="c amber"><b><?php echo $stale; ?></b><span>7 天没动</span></div>
    <div class="c"><b><?php echo $avg; ?></b><span>人均勋章</span></div>
  </div>

  <div class="bar">
    <input id="q" type="search" placeholder="搜名字或孩子码" autocomplete="off">
    <a class="<?php echo $sort === 'new' ? 'on' : ''; ?>" href="?act=list&key=<?php echo urlencode($key); ?>&sort=new">最近</a>
    <a class="<?php echo $sort === 'acc' ? 'on' : ''; ?>" href="?act=list&key=<?php echo urlencode($key); ?>&sort=acc">注册</a>
    <a class="<?php echo $sort === 'stale' ? 'on' : ''; ?>" href="?act=list&key=<?php echo urlencode($key); ?>&sort=stale">掉队</a>
    <a class="<?php echo $sort === 'badge' ? 'on' : ''; ?>" href="?act=list&key=<?php echo urlencode($key); ?>&sort=badge">勋章多</a>
    <a href="?act=csv&key=<?php echo urlencode($key); ?>">导出</a>
  </div>

  <?php if (!$list): ?>
    <div class="empty">
      还没有孩子上报。<br>
      把 <code>report.php?act=ping</code> 发到手机上，看到 <code>ok</code> 就说明服务通了。<br>
      然后家长在勋章页玩一局，数据就会过来。
    </div>
  <?php else: ?>
  <div class="list" id="list">
    <?php foreach ($list as $r):
        $played = (int)$r['played'];
        $total  = max(1, (int)$r['total']);
        $pct    = min(100, round($played / $total * 100));
        $det    = json_decode((string)$r['detail'], true);
        if (!is_array($det)) $det = array();
        $groups = array();
        foreach ($det as $g) {
            $c = isset($g['cat']) && isset($CATS[$g['cat']]) ? $g['cat'] : 'other';
            if (!isset($groups[$c])) $groups[$c] = array();
            $groups[$c][] = $g;
        }
        $isStale = (int)$r['updated'] < $now - 86400 * 7;
        $nm = $r['name'] !== '' ? $r['name'] : '未填名字';
        $search = strtolower($nm . ' ' . $r['code'] . ' ' . $r['age'] . ' ' . ($r['acc'] !== null ? $r['acc'] : ''));
    ?>
    <div class="row<?php echo $isStale ? ' stale' : ''; ?>" data-s="<?php echo htmlspecialchars($search, ENT_QUOTES, 'UTF-8'); ?>">
      <div class="r1">
        <div class="who">
          <b><?php echo htmlspecialchars($nm, ENT_QUOTES, 'UTF-8'); ?></b>
          <?php if ($r['age'] !== ''): ?><i><?php echo htmlspecialchars($r['age'], ENT_QUOTES, 'UTF-8'); ?></i><?php endif; ?>
          <?php if ($r['acc'] !== null): ?>
            <span class="tag acc">账号 <?php echo htmlspecialchars($r['acc'], ENT_QUOTES, 'UTF-8'); ?></span>
          <?php else: ?>
            <span class="tag guest">游客</span>
          <?php endif; ?>
          <s><?php echo htmlspecialchars($r['code'], ENT_QUOTES, 'UTF-8'); ?></s>
        </div>
        <div class="num"><b><?php echo $played; ?><span style="font-size:10px;color:#8A97AC">/<?php echo (int)$r['total']; ?></span></b><span>勋章</span></div>
        <div class="num"><b><?php echo (int)$r['times']; ?></b><span>练习</span></div>
        <div class="num"><b><?php echo (int)$r['cats']; ?></b><span>能力</span></div>
        <div class="tm<?php echo $isStale ? ' warn' : ''; ?>"><?php echo rel_time((int)$r['updated']); ?></div>
      </div>
      <div class="pbar"><i style="width:<?php echo $pct; ?>%"></i></div>
      <div class="det">
        <?php if (!$groups): ?>
          <p style="font-size:12px;color:#8A97AC;margin:12px 0 0">还没有成绩明细。</p>
        <?php else: ?>
          <?php foreach ($CATS as $ck => $cn): if (!isset($groups[$ck])) continue; ?>
            <div class="grp">
              <h3><?php echo $cn; ?> · <?php echo count($groups[$ck]); ?> 个</h3>
              <p>
                <?php
                $items = array();
                foreach ($groups[$ck] as $g) {
                    $gname = (isset($g['name']) && $g['name'] !== '') ? $g['name'] : (isset($g['id']) ? $g['id'] : '?');
                    $s = htmlspecialchars($gname, ENT_QUOTES, 'UTF-8');
                    if (isset($g['best']) && $g['best'] !== null) {
                        $s .= ' <b>' . htmlspecialchars((string)$g['best'], ENT_QUOTES, 'UTF-8') . '</b>';
                    }
                    if (isset($g['n']) && (int)$g['n'] > 1) {
                        $s .= ' ×' . (int)$g['n'];
                    }
                    $items[] = $s;
                }
                echo implode('　', $items);
                ?>
              </p>
            </div>
          <?php endforeach; ?>
        <?php endif; ?>
        <div class="foot2">
          <span>
            首次 <?php echo $r['first_ts'] ? date('Y-m-d', (int)$r['first_ts']) : '—'; ?>
            ・最后 <?php echo $r['updated'] ? date('Y-m-d H:i', (int)$r['updated']) : '—'; ?>
            <?php if ($r['acc'] !== null && $r['ucreated']): ?>
              ・注册 <?php echo date('Y-m-d', (int)$r['ucreated']); ?>
            <?php endif; ?>
          </span>
          <?php if ($r['acc'] !== null): ?>
            <a href="?act=reset&key=<?php echo urlencode($key); ?>&name=<?php echo urlencode($r['acc']); ?>"
               onclick="return confirm('把 <?php echo htmlspecialchars($r['acc'], ENT_QUOTES, 'UTF-8'); ?> 的密码重置成一个临时密码？')">重置密码</a>
          <?php endif; ?>
          <a class="warn" href="?act=del&key=<?php echo urlencode($key); ?>&code=<?php echo urlencode($r['code']); ?>"
             onclick="return confirm('删掉 <?php echo htmlspecialchars($r['code'], ENT_QUOTES, 'UTF-8'); ?> 的全部记录？')">删除</a>
        </div>
      </div>
    </div>
    <?php endforeach; ?>
  </div>
  <?php endif; ?>
</div>
<script>
(function () {
  var q = document.getElementById('q');
  if (q) {
    q.addEventListener('input', function () {
      var v = this.value.toLowerCase().trim();
      var rows = document.querySelectorAll('#list .row');
      for (var i = 0; i < rows.length; i++) {
        rows[i].style.display = (!v || rows[i].dataset.s.indexOf(v) >= 0) ? '' : 'none';
      }
    });
  }
  var rs = document.querySelectorAll('#list .r1');
  for (var j = 0; j < rs.length; j++) {
    rs[j].addEventListener('click', function () {
      this.parentNode.classList.toggle('open');
    });
  }
})();
</script>
</body>
</html>
