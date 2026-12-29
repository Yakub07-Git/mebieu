/* Simpan file: unduhan biasa di browser, atau kemampuan "downloads" jika berjalan sebagai artefak. */
const unduhan = window.claude?.use ? window.claude.use('downloads') : null;
async function simpanFile(filename, data) {
  if (!unduhan) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return true;
  }
  const d = await unduhan;
  if (!d) { showToast('Unduhan tidak tersedia di tampilan ini'); return false; }
  try { await d.save({ filename, data }); return true; }
  catch (e) { showToast('File tidak jadi diunduh'); return false; }
}
// Di artefak, lampiran berupa tautan data: juga perlu lewat simpanFile
if (unduhan) document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[download]');
  if (!a || !a.getAttribute('href').startsWith('data:')) return;
  e.preventDefault();
  const [kepala, isi] = a.getAttribute('href').split(',');
  const byte = Uint8Array.from(atob(isi), c => c.charCodeAt(0));
  simpanFile(a.getAttribute('download'), new Blob([byte], { type: kepala.slice(5).split(';')[0] }));
});
