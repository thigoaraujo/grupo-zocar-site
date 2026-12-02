/* Últimos posts do Instagram no rodapé (02/12).
   A chave da Meta não pode ficar num site estático: o feed vem de um serviço intermediário
   (ex.: Behold.so) que devolve JSON público. Endereço em montar.py, INSTAGRAM_FEED.
   Sem endereço, ou se o feed falhar, fica a grade de exemplo já impressa no HTML. */
(function () {
  var caixa = document.querySelector('[data-insta-feed]');
  if (!caixa) return;
  var url = caixa.getAttribute('data-insta-feed');
  var grade = caixa.querySelector('[data-insta-grade]');
  if (!url || !grade || !window.fetch) return;

  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    var posts = Array.isArray(d) ? d : (d.posts || d.data || []);
    posts = posts.slice(0, 6);
    if (!posts.length) return;
    grade.innerHTML = posts.map(function (p) {
      var img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || p.thumbnailUrl || p.thumbnail_url || p.mediaUrl || p.media_url;
      var link = p.permalink || caixa.getAttribute('data-insta-perfil');
      var legenda = p.prunedCaption || p.caption || 'Post do Instagram do Grupo Zocar Rio';
      return '<li><a href="' + esc(link) + '" target="_blank" rel="noopener"><img src="' + esc(img) + '" alt="' + esc(legenda.slice(0, 120)) + '" width="300" height="300" loading="lazy"></a></li>';
    }).join('');
  }).catch(function () { /* mantém a grade de exemplo */ });
})();
