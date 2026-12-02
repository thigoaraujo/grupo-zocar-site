/* Zocar Rio | pátio, dossiê e cotação */
(function () {
  var WHATSAPP = window.ZOCAR_WHATSAPP || '';
  var DEMO = true; /* prévia: o formulário não envia nada */
  var UNIDADES = window.ZOCAR_PATIO || [];
  var porId = {};
  UNIDADES.forEach(function (u) { porId[u.id] = u; });

  var esc = function (t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };
  var doisDigitos = function (n) { return (n < 10 ? '0' : '') + n; };
  var operacaoTexto = function (u) { return u.operacao.map(function (o) { return o === 'locacao' ? 'Locação' : 'Venda'; }).join(' e '); };

  /* ---------- Movimento: só com JS e sem preferência por menos movimento ---------- */
  var menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!menosMovimento) document.documentElement.classList.add('mexe');
  var obs = ('IntersectionObserver' in window && !menosMovimento) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' }) : null;
  function observar(els) { els.forEach(function (el) { if (obs) obs.observe(el); else el.classList.add('visivel'); }); }
  observar(document.querySelectorAll('[data-revela]'));

  var cab = document.querySelector('.cabecalho');
  var foto = document.querySelector('[data-paralaxe] img, [data-paralaxe] video');
  var panorama = document.querySelector('[data-panorama]');
  var largo = window.matchMedia('(min-width: 900px)');
  var pedido = false;
  var aoRolar = function () {
    pedido = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (cab) cab.classList.toggle('rolou', y > 40);
    if (menosMovimento) return;
    if (foto && largo.matches && y < vh * 1.2) foto.style.transform = 'translate3d(0,' + (y * 0.18).toFixed(1) + 'px,0)';
    if (panorama) {
      var r = panorama.getBoundingClientRect();
      /* 1 quando o topo da seção está no pé da tela, 0 quando ela chega ao meio */
      var fecha = Math.min(1, Math.max(0, (r.top - vh * 0.15) / (vh * 0.75)));
      panorama.style.setProperty('--fecha', fecha.toFixed(3));
    }
  };
  window.addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); } }, { passive: true });
  aoRolar();

  /* ---------- Movimento da Home em página única (17/11) ---------- */
  var secoes = Array.prototype.slice.call(document.querySelectorAll('main > section'));

  /* 1. Linhas que se desenham: cada seção, ao entrar, abre suas linhas em sequência.
        --n é a ordem da linha dentro da seção (limitada, para a última não demorar). */
  secoes.forEach(function (s) {
    s.querySelectorAll('.ph').forEach(function (l, i) { l.style.setProperty('--n', Math.min(i, 14)); });
  });
  if (!menosMovimento && 'IntersectionObserver' in window) {
    var obsSecao = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('em-cena'); obsSecao.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    secoes.forEach(function (s) { obsSecao.observe(s); });
  } else {
    secoes.forEach(function (s) { s.classList.add('em-cena'); });
  }

  /* 2. Profundidade: as fotos andam um pouco mais devagar que a rolagem (propriedade translate,
        separada do transform da máscara). Só em tela larga. */
  var fotosFundo = Array.prototype.slice.call(document.querySelectorAll('.escala figure img, .portfolio__foto img, .marco figure img, .chamada__foto img'));
  var pedidoFotos = false;
  var moverFotos = function () {
    pedidoFotos = false;
    if (!largo.matches) { fotosFundo.forEach(function (im) { im.style.translate = ''; }); return; }
    var vh = window.innerHeight;
    fotosFundo.forEach(function (im) {
      var r = im.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh; /* -1 a 1 em torno do centro da tela */
      im.style.translate = '0 ' + (p * -5).toFixed(2) + '%';
    });
  };
  if (!menosMovimento && fotosFundo.length) {
    document.documentElement.classList.add('profundidade');
    window.addEventListener('scroll', function () { if (!pedidoFotos) { pedidoFotos = true; requestAnimationFrame(moverFotos); } }, { passive: true });
    window.addEventListener('resize', moverFotos);
    moverFotos();
  }

  /* 3. Menu: marca o item da seção que está na tela */
  var linksMenu = Array.prototype.slice.call(document.querySelectorAll('.menu a[href*="#"]'));
  if (linksMenu.length && 'IntersectionObserver' in window) {
    var porAncora = {};
    linksMenu.forEach(function (a) { porAncora[a.getAttribute('href').split('#')[1]] = a; });
    var obsMenu = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        linksMenu.forEach(function (a) { a.classList.remove('ativo'); });
        var a = porAncora[e.target.id];
        if (a) a.classList.add('ativo');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(porAncora).forEach(function (id) { var s = document.getElementById(id); if (s) obsMenu.observe(s); });
    var abertura = document.querySelector('.abertura'); /* de volta ao topo: nenhum item marcado */
    if (abertura) obsMenu.observe(abertura);
  }

  document.querySelectorAll('[data-ano]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Cotação: lista de unidades marcadas (guardada só neste navegador) ---------- */
  var CHAVE = 'zocar-cotacao';
  var cotacao = [];
  try { cotacao = JSON.parse(localStorage.getItem(CHAVE) || '[]').filter(function (id) { return porId[id]; }); } catch (e) { cotacao = []; }
  var guardar = function () { try { localStorage.setItem(CHAVE, JSON.stringify(cotacao)); } catch (e) {} };

  var mensagemWhats = function () {
    var linhas = cotacao.map(function (id) { var u = porId[id]; return id + ' · ' + u.nome + ' (' + u.local + ')'; });
    var texto = 'Olá! Vim pelo site da Zocar Rio e quero um orçamento' + (linhas.length ? ' destas unidades:\n' + linhas.join('\n') : ' de um equipamento.');
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
  };

  var atualizarCotacao = function () {
    var total = cotacao.length;
    document.querySelectorAll('[data-cotacao-total]').forEach(function (el) { el.textContent = doisDigitos(total); });
    document.querySelectorAll('[data-cotacao-atalho]').forEach(function (el) { el.classList.toggle('tem', total > 0); });
    var barra = document.querySelector('[data-cotacao]');
    if (barra) {
      barra.hidden = total === 0;
      document.body.classList.toggle('tem-cotacao', total > 0);
      barra.querySelector('[data-cotacao-lista]').textContent = cotacao.join(' · ');
      barra.querySelector('[data-cotacao-whats]').href = mensagemWhats();
    }
    document.querySelectorAll('[data-unidade]').forEach(function (el) {
      var marcada = cotacao.indexOf(el.getAttribute('data-unidade')) > -1;
      el.classList.toggle('na-cotacao', marcada);
      var b = el.querySelector('.marcar');
      if (b) { b.setAttribute('aria-pressed', String(marcada)); b.textContent = marcada ? '✓ No orçamento' : 'Pedir orçamento'; }
    });
    var noDossie = document.querySelector('[data-dossie-marcar]');
    if (noDossie) {
      var m = cotacao.indexOf(noDossie.getAttribute('data-dossie-marcar')) > -1;
      noDossie.textContent = m ? '✓ No orçamento (remover)' : 'Pedir orçamento';
      noDossie.className = m ? 'botao botao--claro' : 'botao';
    }
    preencherFormulario();
  };

  var alternar = function (id) {
    var i = cotacao.indexOf(id);
    if (i > -1) cotacao.splice(i, 1); else cotacao.push(id);
    guardar(); atualizarCotacao();
  };

  var limpar = document.querySelector('[data-cotacao-limpar]');
  if (limpar) limpar.addEventListener('click', function () { cotacao = []; guardar(); atualizarCotacao(); });

  /* ---------- Pátio: folha de contato com filtros e busca ---------- */
  var patio = document.getElementById('patio');
  var filtro = { operacao: 'todas', tipo: 'todos', busca: '' };

  /* Tipos de equipamento: saem da própria lista, então um tipo novo aparece sozinho */
  var caixaTipos = document.querySelector('[data-tipos]');
  if (caixaTipos) {
    var contaTipo = {};
    UNIDADES.forEach(function (u) { contaTipo[u.nome] = (contaTipo[u.nome] || 0) + 1; });
    caixaTipos.innerHTML = '<button class="tipo" type="button" data-filtro="tipo" data-valor="todos" aria-pressed="true">Todos <span>' + UNIDADES.length + '</span></button>' +
      Object.keys(contaTipo).sort().map(function (n) {
        return '<button class="tipo" type="button" data-filtro="tipo" data-valor="' + esc(n) + '" aria-pressed="false">' + esc(n) + ' <span>' + contaTipo[n] + '</span></button>';
      }).join('');
  }

  /* Catálogo: cartões iguais, para comparar unidades lado a lado */
  var unidadeHTML = function (u, i) {
    var selos = u.operacao.map(function (o) { return '<span class="selo selo--' + o + '">' + (o === 'locacao' ? 'Locação' : 'Venda') + '</span>'; }).join('');
    return '<li class="unidade" data-unidade="' + u.id + '" data-revela style="--i:' + (i % 3) + '">' +
      '<button class="unidade__foto" type="button" data-abrir="' + u.id + '" aria-label="Abrir a ficha da unidade ' + u.id + ', ' + esc(u.nome) + '">' +
      '<img src="img/patio/' + u.foto + '.jpg" alt="" width="1200" height="800" loading="lazy">' +
      '<span class="unidade__selos">' + selos + '</span></button>' +
      '<div class="unidade__corpo">' +
        '<span class="unidade__id">' + u.id + '</span>' +
        '<h3 class="unidade__nome">' + esc(u.nome) + '</h3>' +
        '<span class="unidade__meta"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>' + esc(u.local) + '</span>' +
        '<div class="unidade__acoes">' +
          '<button class="unidade__ficha" type="button" data-abrir="' + u.id + '">Ver ficha</button>' +
          '<button class="marcar" type="button" data-marcar="' + u.id + '" aria-pressed="false">Pedir orçamento</button>' +
        '</div>' +
      '</div></li>';
  };

  var desenharPatio = function () {
    if (!patio) return;
    var termo = filtro.busca.toLowerCase();
    var lista = UNIDADES.filter(function (u) {
      return (filtro.operacao === 'todas' || u.operacao.indexOf(filtro.operacao) > -1) &&
             (filtro.tipo === 'todos' || u.nome === filtro.tipo || u.tipo === filtro.tipo) &&
             (!termo || (u.id + ' ' + u.nome + ' ' + u.local).toLowerCase().indexOf(termo) > -1);
    });
    var limite = +patio.getAttribute('data-limite') || 0;
    if (limite) lista = lista.slice(0, limite);
    var contagem = document.querySelector('[data-patio-contagem]');
    if (contagem) contagem.textContent = lista.length + (lista.length === 1 ? ' equipamento' : ' equipamentos');
    var limpar = document.querySelector('[data-limpar]');
    if (limpar) limpar.hidden = filtro.operacao === 'todas' && filtro.tipo === 'todos' && !filtro.busca;
    patio.innerHTML = lista.length ? lista.map(function (u, i) { return unidadeHTML(u, i); }).join('') :
      '<li class="patio-vazio">Nenhum equipamento encontrado. Peça pelo WhatsApp: a equipe procura para você.</li>';
    atualizarCotacao();
    observar(patio.querySelectorAll('[data-revela]'));
  };

  document.querySelectorAll('[data-filtro]').forEach(function (b) {
    b.addEventListener('click', function () {
      var tipo = b.getAttribute('data-filtro');
      filtro[tipo] = b.getAttribute('data-valor');
      document.querySelectorAll('[data-filtro="' + tipo + '"]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      desenharPatio();
    });
  });
  var busca = document.querySelector('[data-busca]');
  if (busca) busca.addEventListener('input', function () { filtro.busca = busca.value.trim(); desenharPatio(); });
  var limparBtn = document.querySelector('[data-limpar]');
  if (limparBtn) limparBtn.addEventListener('click', function () {
    filtro.operacao = 'todas'; filtro.tipo = 'todos'; filtro.busca = '';
    if (busca) busca.value = '';
    document.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-valor') === 'todas' || x.getAttribute('data-valor') === 'todos')); });
    desenharPatio();
  });

  /* ---------- Dossiê da unidade ---------- */
  var dossie = document.querySelector('[data-dossie]');
  var pendente = '<dd class="pendente">[A CONFIRMAR]</dd>';
  var vistas = ['Perfil esquerdo', 'Frente', 'Traseira', 'Painel e horímetro'];

  var abrirDossie = function (id) {
    var u = porId[id];
    if (!u || !dossie) return;
    var msg = encodeURIComponent('Olá! Vim pelo site da Zocar Rio. Quero saber mais sobre a unidade ' + u.id + ' (' + u.nome + ').');
    dossie.innerHTML =
      '<div class="dossie__grade">' +
        '<div class="dossie__fotos">' +
          '<div class="principal"><img src="img/patio/' + u.foto + '.jpg" alt="' + esc(u.nome) + ', unidade ' + u.id + '" width="1200" height="800"></div>' +
          vistas.map(function (v, i) { return i === 0 ? '<div class="vista atual"><img src="img/patio/' + u.foto + '-p.jpg" alt="' + v + '"></div>' : '<div class="vista">' + v + ' · a fotografar</div>'; }).join('') +
        '</div>' +
        '<div class="dossie__dados">' +
          '<div class="dossie__topo"><div><span class="mono">' + u.id + '</span><h2 id="dossie-titulo">' + esc(u.nome) + '</h2></div>' +
          '<button class="dossie__fechar" type="button" data-fechar aria-label="Fechar o dossiê">×</button></div>' +
          '<dl>' +
            '<dt>Operação</dt><dd>' + operacaoTexto(u) + '</dd>' +
            '<dt>Localização</dt><dd>' + esc(u.local) + '</dd>' +
            '<dt>Marca e modelo</dt>' + pendente +
            '<dt>Ano</dt>' + pendente +
            '<dt>Horímetro ou km</dt>' + pendente +
            '<dt>Procedência</dt>' + pendente +
            '<dt>Revisão</dt>' + pendente +
          '</dl>' +
          '<div class="dossie__acoes">' +
            '<button class="botao" type="button" data-dossie-marcar="' + u.id + '">Pedir orçamento</button>' +
            '<a class="link" href="https://wa.me/' + WHATSAPP + '?text=' + msg + '" target="_blank" rel="noopener">Perguntar sobre esta unidade no WhatsApp</a>' +
          '</div>' +
          '<p class="dossie__credito">Foto: ' + esc(u.credito) + '</p>' +
        '</div>' +
      '</div>';
    if (!dossie.open) dossie.showModal();
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    atualizarCotacao();
  };

  var fecharDossie = function () {
    if (dossie && dossie.open) dossie.close();
  };
  if (dossie) {
    dossie.addEventListener('close', function () { if (/^#Z-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); });
    dossie.addEventListener('click', function (e) { if (e.target === dossie) fecharDossie(); });
  }

  /* Um só ouvinte para os cliques do pátio e do dossiê */
  document.addEventListener('click', function (e) {
    var alvo = e.target.closest('[data-abrir],[data-marcar],[data-dossie-marcar],[data-fechar]');
    if (!alvo) return;
    if (alvo.hasAttribute('data-abrir')) abrirDossie(alvo.getAttribute('data-abrir'));
    else if (alvo.hasAttribute('data-marcar')) alternar(alvo.getAttribute('data-marcar'));
    else if (alvo.hasAttribute('data-dossie-marcar')) alternar(alvo.getAttribute('data-dossie-marcar'));
    else if (alvo.hasAttribute('data-fechar')) fecharDossie();
  });

  /* ---------- Formulário de contato: leva a cotação junto ---------- */
  var form = document.getElementById('form-contato');
  function preencherFormulario() {
    if (!form) return;
    var caixa = form.querySelector('[data-form-cotacao]');
    var campo = form.querySelector('input[name="unidades"]');
    caixa.hidden = cotacao.length === 0;
    caixa.querySelector('ul').innerHTML = cotacao.map(function (id) { return '<li><span class="mono">' + id + '</span> ' + esc(porId[id].nome) + '</li>'; }).join('');
    campo.value = cotacao.join(', ');
  }
  if (form) {
    var aviso = form.querySelector('.form__aviso');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!form.nome.value.trim() || !form.telefone.value.trim()) {
        aviso.className = 'form__aviso erro';
        aviso.textContent = 'Preencha nome e telefone para a equipe conseguir retornar.';
        return;
      }
      aviso.className = 'form__aviso ok';
      aviso.textContent = DEMO ?
        'Prévia de demonstração: nada foi enviado. Na versão final, o pedido chega à equipe comercial com as unidades marcadas.' :
        'Pedido enviado. A equipe retorna em breve.';
    });
  }

  document.querySelectorAll('[data-total-patio]').forEach(function (el) { el.textContent = doisDigitos(UNIDADES.length) + ' unidades'; });
  desenharPatio();
  atualizarCotacao();
  if (/^#Z-\d+$/.test(location.hash)) abrirDossie(location.hash.slice(1));
})();

/* Menu do celular (17/11): botão abre e fecha o painel; fecha ao escolher uma seção ou com Esc */
(function () {
  var botao = document.querySelector('.menu-botao');
  var menu = document.getElementById('menu-principal');
  if (!botao || !menu) return;
  var definir = function (aberto) {
    botao.setAttribute('aria-expanded', String(aberto));
    botao.lastChild.textContent = aberto ? 'Fechar' : 'Menu';
    if (aberto) { var cab = document.querySelector('.cabecalho'); menu.style.setProperty('--topo-menu', Math.round(cab.getBoundingClientRect().bottom) + 'px'); }
    document.body.classList.toggle('menu-aberto', aberto);
  };
  botao.addEventListener('click', function () { definir(botao.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) definir(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) { definir(false); botao.focus(); } });
  window.matchMedia('(min-width: 760px)').addEventListener('change', function (q) { if (q.matches) definir(false); });
})();

// Prévia com lorem ipsum: liga e desliga os selos de contagem de caracteres
(function () {
  var b = document.querySelector('.demo__contagem');
  if (!b) return;
  b.addEventListener('click', function () {
    var oculta = document.body.classList.toggle('sem-contagem');
    b.setAttribute('aria-pressed', String(!oculta));
    b.textContent = oculta ? 'Mostrar contagem' : 'Ocultar contagem';
  });
})();

// Vídeo da abertura: quem pede menos movimento vê só a capa parada
(function () {
  var v = document.querySelector('.abertura__video');
  if (v && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); }
})();

/* ---------- Movimento revisto (26/11) ----------
   1. Títulos sobem linha a linha, saindo de trás de uma máscara (palavras agrupadas pela linha em que caem).
   2. Fotos disparam um pouco antes de entrar na tela, com abertura mais curta (ver CSS). */
(function () {
  if (!document.documentElement.classList.contains('mexe')) return;

  var titulos = Array.prototype.slice.call(document.querySelectorAll('main h1, main h2:not(.so-leitor)'));
  titulos.forEach(function (t) {
    var andar = function (no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) {
          var partes = f.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          partes.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var cx = document.createElement('span'); cx.className = 'pal';
            var dentro = document.createElement('span'); dentro.textContent = p;
            cx.appendChild(dentro); frag.appendChild(cx);
          });
          f.parentNode.replaceChild(frag, f);
        } else if (f.nodeType === 1 && !f.classList.contains('so-leitor') && !f.classList.contains('pal')) {
          andar(f);
        }
      });
    };
    andar(t);
    t.classList.add('titulo-mascara');
  });

  /* número da linha de cada palavra, para o atraso em cascata */
  var numerar = function () {
    titulos.forEach(function (t) {
      var topo = null, linha = -1;
      t.querySelectorAll('.pal').forEach(function (p) {
        var y = Math.round(p.offsetTop);
        if (topo === null || Math.abs(y - topo) > 4) { topo = y; linha++; }
        p.style.setProperty('--l', linha);
      });
    });
  };
  numerar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(numerar);
  var espera; window.addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(numerar, 200); });

  /* fotos: observador próprio, que dispara antes de a foto entrar na tela */
  if ('IntersectionObserver' in window) {
    var obsFoto = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visivel'); obsFoto.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px 12% 0px' });
    document.querySelectorAll('[data-revela="mascara"]').forEach(function (f) { obsFoto.observe(f); });
  }
})();

/* ---------- Setores em carrossel (02/12; variação A escolhida) ----------
   Setas andam um cartão; esmaecimento só do lado em que ainda há cartões; arrastar com o mouse;
   rodinha do mouse anda um cartão por giro e, no primeiro ou no último, devolve a rolagem à página. */
(function () {
  var lista = document.querySelector('[data-carrossel]');
  if (!lista) return;
  var setas = document.querySelectorAll('[data-setores]');
  var passo = function () { var li = lista.querySelector('li'); return li ? li.getBoundingClientRect().width + (parseFloat(getComputedStyle(lista).columnGap) || 0) : lista.clientWidth; };
  var noInicio = function () { return lista.scrollLeft <= 2; };
  var noFim = function () { return lista.scrollLeft >= lista.scrollWidth - lista.clientWidth - 2; };
  var atualiza = function () {
    var antes = !noInicio(), depois = !noFim();
    lista.classList.toggle('tem-antes', antes);
    lista.classList.toggle('tem-depois', depois);
    setas.forEach(function (b) { b.disabled = b.getAttribute('data-setores') === '-1' ? !antes : !depois; });
  };
  var anda = function (dir) { lista.scrollBy({ left: passo() * dir }); };
  setas.forEach(function (b) { b.addEventListener('click', function () { anda(+b.getAttribute('data-setores')); }); });
  lista.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); anda(e.key === 'ArrowRight' ? 1 : -1); }
  });
  lista.addEventListener('scroll', atualiza, { passive: true });
  window.addEventListener('resize', atualiza);
  window.addEventListener('load', atualiza);
  atualiza();

  /* rodinha: um cartão por giro (com trava curta para um giro não pular vários);
     o deslize lateral do touchpad continua nativo */
  var travado = false, soltar;
  lista.addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var dir = e.deltaY > 0 ? 1 : -1;
    if ((dir > 0 && noFim()) || (dir < 0 && noInicio())) return;   // nas pontas, a página rola
    e.preventDefault();
    clearTimeout(soltar); soltar = setTimeout(function () { travado = false; }, 260);
    if (travado) return;
    travado = true;
    anda(dir);
  }, { passive: false });

  /* arrastar com o mouse (no toque o navegador já rola sozinho) */
  var x0 = 0, s0 = 0, moveu = false, segurando = false;
  lista.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    segurando = true; moveu = false; x0 = e.clientX; s0 = lista.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!segurando) return;
    var dx = e.clientX - x0;
    if (!moveu && Math.abs(dx) > 5) { moveu = true; lista.classList.add('arrastando'); }
    if (moveu) lista.scrollLeft = s0 - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!segurando) return; segurando = false;
    if (!moveu) return;
    lista.classList.remove('arrastando');
    var p = passo(); lista.scrollTo({ left: Math.round(lista.scrollLeft / p) * p });
  });
  lista.addEventListener('dragstart', function (e) { e.preventDefault(); });
})();

/* ---------- Cronologia no celular e tablet (02/12): tracinhos que acompanham o carrossel ---------- */
(function () {
  var secao = document.querySelector('.cronologia');
  var cr = document.querySelector('.cronologia__trilho');
  if (!secao || !cr) return;
  var marcos = Array.prototype.slice.call(cr.querySelectorAll('.marco'));
  if (marcos.length < 2) return;
  var nav = document.createElement('div');
  nav.className = 'cronologia__pontos';
  nav.setAttribute('aria-label', 'Marcos da história');
  marcos.forEach(function (m, n) {
    var b = document.createElement('button'); b.type = 'button';
    var ano = m.querySelector('.marco__ano');
    b.setAttribute('aria-label', 'Ver marco ' + (n + 1) + (ano ? ': ' + ano.textContent.trim() : ''));
    b.addEventListener('click', function () { cr.scrollTo({ left: m.offsetLeft - parseFloat(getComputedStyle(cr).scrollPaddingLeft || 0), behavior: 'smooth' }); });
    nav.appendChild(b);
  });
  secao.appendChild(nav);
  var botoes = nav.children;
  var atualiza = function () {
    var ref = cr.scrollLeft + (parseFloat(getComputedStyle(cr).scrollPaddingLeft) || 0), melhor = 0, dist = Infinity;
    if (cr.scrollLeft >= cr.scrollWidth - cr.clientWidth - 2) melhor = marcos.length - 1;
    else marcos.forEach(function (m, n) { var d = Math.abs(m.offsetLeft - ref); if (d < dist) { dist = d; melhor = n; } });
    Array.prototype.forEach.call(botoes, function (b, n) { b.classList.toggle('ativo', n === melhor); b.setAttribute('aria-current', n === melhor ? 'true' : 'false'); });
    var rola = cr.scrollWidth > cr.clientWidth + 2;
    cr.classList.toggle('tem-antes', rola && cr.scrollLeft > 2);
    cr.classList.toggle('tem-depois', rola && cr.scrollLeft < cr.scrollWidth - cr.clientWidth - 2);
  };
  cr.addEventListener('scroll', atualiza, { passive: true });
  window.addEventListener('resize', atualiza);
  atualiza();
})();

/* ---------- Formulário de contato (02/12, briefing pág. 13) ----------
   Valida no navegador, com mensagem em cada campo; máscara de telefone; isca contra robôs.
   Envio: window.ZOCAR_FORM (montar.py, FORM_ENDPOINT). Vazio = prévia: nada é enviado. */
(function () {
  var form = document.getElementById('form-mensagem');
  if (!form) return;
  var aviso = form.querySelector('.mensagem__aviso');
  var botao = form.querySelector('.mensagem__enviar');
  var destino = window.ZOCAR_FORM || '';

  var tel = form.telefone;
  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').slice(0, 11), v = d;
    if (d.length > 2) v = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 6) v = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    tel.value = v;
  });

  var regras = {
    nome: function (v) { return v.trim().length >= 2 || 'Informe seu nome.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Informe um e-mail válido.'; },
    telefone: function (v) { var n = v.replace(/\D/g, '').length; return (n === 10 || n === 11) || 'Informe o telefone com DDD.'; },
    assunto: function (v) { return !!v || 'Escolha o assunto.'; },
    mensagem: function (v) { return v.trim().length >= 10 || 'Conte um pouco do que você precisa.'; },
    aceite: function (_, el) { return el.checked || 'É preciso concordar para enviarmos a resposta.'; }
  };
  var confere = function (nome) {
    var el = form.elements[nome], r = regras[nome](el.value, el);
    var caixa = el.closest('.campo'), erro = caixa.querySelector('.campo__erro');
    var ok = r === true;
    caixa.classList.toggle('campo--erro', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    if (erro && erro.id) { el.setAttribute('aria-describedby', erro.id); erro.textContent = ok ? '' : r; }
    return ok;
  };
  Object.keys(regras).forEach(function (nome) {
    var el = form.elements[nome];
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur', function () { confere(nome); });
    el.addEventListener('input', function () { if (el.closest('.campo').classList.contains('campo--erro')) confere(nome); });
  });

  var mostra = function (tipo, texto) { aviso.className = 'mensagem__aviso ' + tipo; aviso.textContent = texto; };

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var falhas = Object.keys(regras).filter(function (n) { return !confere(n); });
    if (falhas.length) {
      var primeiro = form.elements[falhas[0]];
      primeiro.closest('.campo').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      primeiro.focus({ preventScroll: true });
      mostra('erro', falhas.length === 1 ? 'Falta 1 campo.' : 'Faltam ' + falhas.length + ' campos.');
      return;
    }
    if (form.site.value) { form.reset(); mostra('ok', 'Mensagem enviada. Obrigado!'); return; }   // isca: robô
    if (!destino) {
      mostra('ok', 'Prévia de demonstração: a mensagem não foi enviada. Na versão final, ela chega ao comercial do Grupo Zocar Rio.');
      return;
    }
    botao.disabled = true; botao.classList.add('enviando');
    var dados = new FormData(form); dados.delete('site');
    var appsScript = /script\.google\.com/.test(destino);
    fetch(destino, appsScript ? { method: 'POST', body: dados, mode: 'no-cors' } : { method: 'POST', body: dados, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!appsScript && !r.ok) throw new Error(r.status); })
      .then(function () { form.reset(); mostra('ok', 'Mensagem enviada. Nossa equipe responde em breve.'); })
      .catch(function () { mostra('erro', 'Não foi possível enviar agora. Tente de novo ou fale pelo telefone ou e-mail ao lado.'); })
      .then(function () { botao.disabled = false; botao.classList.remove('enviando'); });
  });
})();
