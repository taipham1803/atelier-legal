// Atelier share-link viewer: index.html?id=<recordName>
// Reads one SharedItem record from the CloudKit public database (read-only,
// API token) and shows it. Schema: docs/phase9/share-links.md (keep the field
// names in step with ios/Atelier/Documents/ShareLinks.swift).
'use strict';

var CONFIG = {
  containerIdentifier: 'iCloud.taipn.space.atelier',
  // CloudKit Console › API Access › API Tokens (read-only use, allowed origin:
  // https://taipham1803.github.io). Replace before publishing.
  apiToken: '94b000573581322f9f68169b23470f65d3debf2061e47d6be148b30404f295eb',
  // 'production' for the App Store app; 'development' for Xcode builds.
  environment: 'production',
  // App Store page of Atelier (fill in the numeric Apple ID from App Store Connect).
  appStoreURL: 'https://apps.apple.com/app/id6843751058',
  reportEmail: 'codedesigndev@gmail.com',
  // Same threshold as ShareReportRules.hideAfter in the app.
  hideAfterReports: 3
};

var STRINGS = {
  en: {
    loading: 'Loading…',
    open: 'Open in Atelier',
    download: 'Download',
    downloadImage: 'Download image',
    noApp: 'Don’t have Atelier?',
    getApp: 'Get it on the App Store',
    ipad: '(iPad).',
    shared: 'Shared with an Atelier link. Only people who have the link can see it.',
    report: 'Report',
    privacy: 'Privacy',
    support: 'Support',
    by: 'by {0}',
    artwork: 'Artwork',
    artworkFile: 'Atelier file with layers',
    brush: 'Brush',
    brushset: 'Brush set',
    palette: 'Palette',
    untitled: 'Untitled',
    missing: 'This link is missing its code. Ask for the whole link again.',
    removed: 'This link no longer works. The person who shared it may have stopped sharing.',
    expired: 'This link has expired.',
    reported: 'This link was reported and is hidden.',
    offline: 'Couldn’t load the link. Check your connection and try again.',
    notConfigured: 'This page isn’t set up yet.',
    reportSubject: 'Report Atelier link {0}',
    reportBody: 'Link: {0}\nWhat is wrong with it:\n'
  },
  vi: {
    loading: 'Đang tải…',
    open: 'Mở trong Atelier',
    download: 'Tải về',
    downloadImage: 'Tải ảnh',
    noApp: 'Chưa có Atelier?',
    getApp: 'Tải trên App Store',
    ipad: '(iPad).',
    shared: 'Được chia sẻ bằng link Atelier. Chỉ người có link mới xem được.',
    report: 'Báo cáo',
    privacy: 'Quyền riêng tư',
    support: 'Hỗ trợ',
    by: 'của {0}',
    artwork: 'Tranh',
    artworkFile: 'File Atelier có layer',
    brush: 'Cọ',
    brushset: 'Bộ cọ',
    palette: 'Bảng màu',
    untitled: 'Chưa đặt tên',
    missing: 'Link thiếu mã. Hãy xin lại link đầy đủ.',
    removed: 'Link này không còn dùng được. Có thể người chia sẻ đã ngừng chia sẻ.',
    expired: 'Link này đã hết hạn.',
    reported: 'Link này đã bị báo cáo và được ẩn.',
    offline: 'Không tải được link. Kiểm tra kết nối rồi thử lại.',
    notConfigured: 'Trang này chưa được thiết lập.',
    reportSubject: 'Báo cáo link Atelier {0}',
    reportBody: 'Link: {0}\nVấn đề:\n'
  }
};

var params = new URLSearchParams(location.search);
var lang = (params.get('lang') || navigator.language || 'en').toLowerCase().indexOf('vi') === 0 ? 'vi' : 'en';
var S = STRINGS[lang];
var id = params.get('id') || '';

function t(key, arg) { return (S[key] || STRINGS.en[key] || key).replace('{0}', arg == null ? '' : arg); }
function $(x) { return document.getElementById(x); }

function translatePage() {
  document.documentElement.lang = lang;
  var nodes = document.querySelectorAll('[data-t]');
  for (var i = 0; i < nodes.length; i++) nodes[i].textContent = t(nodes[i].getAttribute('data-t'));
  if (lang === 'vi') { $('privacy').href = '../privacy-vi.html'; $('support').href = '../support-vi.html'; }
  $('store').href = $('store-alt').href = CONFIG.appStoreURL;
  $('open').href = 'atelier://share/' + encodeURIComponent(id);
  var mail = 'mailto:' + CONFIG.reportEmail +
    '?subject=' + encodeURIComponent(t('reportSubject', id)) +
    '&body=' + encodeURIComponent(t('reportBody', location.href));
  $('report').href = mail;
}

function show(which) {
  $('loading').hidden = which !== 'loading';
  $('message').hidden = which !== 'message';
  $('item').hidden = which !== 'item';
}

function fail(key) {
  $('message-text').textContent = t(key);
  show('message');
}

function validId(s) { return /^[A-Za-z0-9_-]{16,64}$/.test(s); }

function value(rec, key) {
  var f = rec.fields && rec.fields[key];
  return f ? f.value : undefined;
}

/// CloudKit download URLs carry a ${f} placeholder for the file name.
function assetURL(asset, name) {
  if (!asset || !asset.downloadURL) return null;
  return asset.downloadURL.replace('${f}', encodeURIComponent(name));
}

function safeName(s) { return (s || 'Atelier').replace(/[\/\\:?%*|"<>]/g, '-').trim() || 'Atelier'; }

function render(rec, reporters) {
  var expires = value(rec, 'expiresAt');
  if (expires && expires <= Date.now()) return fail('expired');
  if (reporters >= CONFIG.hideAfterReports) return fail('reported');

  var kind = value(rec, 'kind') || 'artwork';
  var title = value(rec, 'title') || t('untitled');
  var author = value(rec, 'author') || '';
  var w = value(rec, 'width'), h = value(rec, 'height');
  var fileName = value(rec, 'fileName');
  var fileSize = value(rec, 'fileSize');
  var made = value(rec, 'madeAt') || (rec.created && rec.created.timestamp);

  document.title = title + ' – Atelier';
  $('title').textContent = title;

  var parts = [];
  if (author) parts.push(t('by', author));
  if (kind === 'artwork') {
    if (w && h) parts.push(w + ' × ' + h + ' px');
    if (fileName) parts.push(t('artworkFile'));
  } else {
    parts.push(t(kind));
  }
  if (fileSize) parts.push(fileSize >= 1048576 ? (fileSize / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(fileSize / 1024)) + ' KB');
  if (made) parts.push(new Date(made).toLocaleDateString(lang === 'vi' ? 'vi-VN' : undefined, { year: 'numeric', month: 'short', day: 'numeric' }));
  $('meta').textContent = parts.join(' · ');

  var base = safeName(title);
  var img = assetURL(value(rec, 'image'), base + '.jpg') || assetURL(value(rec, 'thumb'), base + '.jpg');
  if (img) { $('image').src = img; $('image').alt = title; } else { $('figure').hidden = true; }

  // Artworks download the image; brushes and palettes download their file.
  var dl = kind === 'artwork' ? img : assetURL(value(rec, 'file'), fileName || (base + '.' + kind));
  if (dl) {
    $('download').href = dl;
    $('download').textContent = kind === 'artwork' ? t('downloadImage') : t('download');
  } else {
    $('download').hidden = true;
  }
  show('item');
}

function start() {
  translatePage();
  if (!validId(id)) return fail('missing');
  if (CONFIG.apiToken.indexOf('REPLACE_') === 0) return fail('notConfigured');
  try {
    CloudKit.configure({
      containers: [{
        containerIdentifier: CONFIG.containerIdentifier,
        apiTokenAuth: { apiToken: CONFIG.apiToken, persist: false },
        environment: CONFIG.environment
      }]
    });
  } catch (e) {
    return fail('offline');
  }
  var db = CloudKit.getDefaultContainer().publicCloudDatabase;
  var keys = ['kind', 'title', 'author', 'width', 'height', 'madeAt', 'expiresAt', 'image', 'thumb', 'file', 'fileName', 'fileSize'];
  db.fetchRecords([id], { desiredKeys: keys }).then(function (res) {
    if (res.hasErrors) {
      var code = res.errors[0] && res.errors[0].ckErrorCode;
      return fail(code === 'NOT_FOUND' ? 'removed' : 'offline');
    }
    var rec = res.records[0];
    if (!rec || rec.deleted) return fail('removed');
    // Distinct accounts that reported it (needs Report.item queryable).
    return db.performQuery({
      recordType: 'Report',
      filterBy: [{ fieldName: 'item', comparator: 'EQUALS', fieldValue: { value: id } }]
    }, { desiredKeys: ['item'], resultsLimit: 50 }).then(function (q) {
      var who = {};
      if (!q.hasErrors) q.records.forEach(function (r) { if (r.created && r.created.userRecordName) who[r.created.userRecordName] = 1; });
      render(rec, Object.keys(who).length);
    }, function () { render(rec, 0); });
  }, function () { fail('offline'); });
}

if (window.CloudKit) {
  document.addEventListener('DOMContentLoaded', start);
} else {
  window.addEventListener('cloudkitloaded', start);
}
// Before CloudKit JS arrives (or if it never does), the page is still translated.
document.addEventListener('DOMContentLoaded', function () {
  translatePage();
  if (!validId(id)) fail('missing');
});
