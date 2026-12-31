/* 很小的 .xlsx 產生器：makeXlsx([{name, rows, widths}]) → Blob（不壓縮的 zip） */
window.makeXlsx = function (sheets) {
  'use strict';
  function x(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function col(i) { return String.fromCharCode(65 + i); }
  var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = NS + 'spreadsheetml/2006/main', RL = NS + 'officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  var files = {};
  files['[Content_Types].xml'] = H + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + T + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + T + 'styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + T + 'worksheet+xml"/>'; }).join('') + '</Types>';
  files['_rels/.rels'] = H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + RL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  files['xl/workbook.xml'] = H + '<workbook xmlns="' + M + '" xmlns:r="' + RL + '"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + x(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
  files['xl/_rels/workbook.xml.rels'] = H + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + RL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId99" Type="' + RL + '/styles" Target="styles.xml"/></Relationships>';
  files['xl/styles.xml'] = H + '<styleSheet xmlns="' + M + '"><fonts count="2"><font><sz val="12"/><name val="微軟正黑體"/></font><font><b/><sz val="12"/><name val="微軟正黑體"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf xfId="0" fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  sheets.forEach(function (s, i) {
    files['xl/worksheets/sheet' + (i + 1) + '.xml'] = H + '<worksheet xmlns="' + M + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>' + s.widths.map(function (w, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + s.rows.map(function (r, n) {
      return '<row r="' + (n + 1) + '">' + r.map(function (v, c) {
        var a = ' r="' + col(c) + (n + 1) + '" s="' + (n ? 1 : 2) + '"';
        return typeof v === 'number' ? '<c' + a + '><v>' + v + '</v></c>' : '<c' + a + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('') + '</sheetData><pageSetup paperSize="9" orientation="' + (s.landscape ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/></worksheet>';
  });
  var tb = []; for (var n = 0; n < 256; n++) { var c = n; for (var j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; }
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = tb[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function le(v, n) { var a = []; for (var i = 0; i < n; i++) a.push((v >>> (8 * i)) & 255); return a; }
  var out = [], cen = [], off = 0, enc = new TextEncoder(), names = Object.keys(files);
  names.forEach(function (nm) {
    var d = enc.encode(files[nm]), f = enc.encode(nm);
    var h = [].concat(le(20, 2), le(0x800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc(d), 4), le(d.length, 4), le(d.length, 4), le(f.length, 2), le(0, 2));
    out.push(new Uint8Array([0x50, 0x4b, 3, 4].concat(h)), f, d);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0].concat(h, le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4)))); cen.push(f);
    off += 4 + h.length + f.length + d.length;
  });
  var cl = cen.reduce(function (s, b) { return s + b.length; }, 0);
  return new Blob(out.concat(cen, [new Uint8Array([0x50, 0x4b, 5, 6].concat(le(0, 4), le(names.length, 2), le(names.length, 2), le(cl, 4), le(off, 4), le(0, 2)))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
