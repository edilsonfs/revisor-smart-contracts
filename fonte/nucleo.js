// Núcleo de análise: porta do extrair.py e do diagramas.py (skill analise-smart-contracts) + rubrica.
// Sem DOM: roda no navegador e no Node (para teste).
var Nucleo = (function () {
  'use strict';
  var RE_VALOR = /pre[cç]o|price|fee|taxa|tarifa|rate|valor|cost|custo|percent|bps|comiss|multa|juros|interest|pontosPor|cashback/i;
  var RE_TAXA = /taxa|fee|bps|comiss|multa|juros|percent|tarifa/i;
  var RE_BLOQUEIO = /black|blocked|bloque|frozen|freeze|congel|banned|deny|suspens/i;
  var RE_CONFISCO = /confisc|liquid|slash|seize|forfeit|burnFrom|penal|expir|cancel|revog|zerar/i;
  var RE_TERCEIRO = /disput|arbitr|resolv|juiz|veredit|oracul|oracle|decid|mediac/i;
  var RE_DADOS = /cpf|cnpj|e_?mail|telefone|phone|nascimento|birth|\brg\b|passaporte|passport/i;
  var DONO = '(?:owner\\s*\\(\\s*\\)|\\w*(?:owner|dono|admin|gov|operador|operator|manager|gestor|fornecedor|treasury|tesour)\\w*)';
  var RE_DONO = new RegExp(DONO, 'i');
  var RE_CHECA_DONO = new RegExp('msg\\.sender\\s*[!=]=\\s*' + DONO + '|' + DONO + '\\s*[!=]=\\s*msg\\.sender|_checkOwner\\s*\\(|_checkRole\\s*\\(|hasRole\\s*\\(', 'i');
  var RE_MOD_PRIV = /^(only(owner|admin|role|governance|gov|operator|manager|dono|fornecedor|authorized|minter|pauser|upgrader|treasury|keeper|oracle|owneroradmin)\w*|auth|requiresauth|restricted|somentedono|apenasdono)$/i;
  var RE_MOD_PAUSA = /^(whenNotPaused|notPaused|naoPausado|quandoAtivo|whenActive)$/i;
  var RE_MOD_REENT = /nonReentrant|noReentrancy|reentrancyGuard|lock|mutex|semReentrada/i;
  var PALAVRAS = ['public', 'external', 'internal', 'private', 'view', 'pure', 'payable', 'virtual', 'override', 'nonpayable', 'constant', 'returns'];
  var IDX = '\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\]';

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function limpar(src) {
    var out = [], i = 0, n = src.length;
    while (i < n) {
      var c = src[i], nx = src[i + 1];
      if (c === '/' && nx === '/') {
        var j = src.indexOf('\n', i); if (j < 0) j = n;
        out.push(' '.repeat(j - i)); i = j;
      } else if (c === '/' && nx === '*') {
        var k = src.indexOf('*/', i + 2); k = k < 0 ? n : k + 2;
        out.push(src.slice(i, k).replace(/[^\n]/g, ' ')); i = k;
      } else if (c === '"' || c === "'") {
        var q = i + 1;
        while (q < n && src[q] !== c && src[q] !== '\n') q += src[q] === '\\' ? 2 : 1;
        var fim = (q < n && src[q] === c) ? q + 1 : q;
        out.push(src.slice(i, fim).replace(/[^\n]/g, ' ')); i = fim;
      } else { out.push(c); i++; }
    }
    return out.join('');
  }

  function casar(t, i, a, f) {
    a = a || '{'; f = f || '}';
    var p = 0;
    for (var j = i; j < t.length; j++) {
      if (t[j] === a) p++;
      else if (t[j] === f) { p--; if (p === 0) return j; }
    }
    return t.length - 1;
  }

  function dividirArgs(s) {
    var partes = [], p = 0, atual = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if ('([{'.indexOf(ch) >= 0) p++;
      else if (')]}'.indexOf(ch) >= 0) p--;
      if (ch === ',' && p === 0) { partes.push(atual.trim()); atual = ''; } else atual += ch;
    }
    if (atual.trim()) partes.push(atual.trim());
    return partes;
  }

  function Fonte(nome, src) {
    this.nome = nome;
    this.src = src.replace(/\r\n/g, '\n');
    this.limpo = limpar(this.src);
    this.linhas = this.src.split('\n');
    this.limpoLinhas = this.limpo.split('\n');
    this.nl = [];
    for (var i = 0; i < this.src.length; i++) if (this.src.charCodeAt(i) === 10) this.nl.push(i);
  }
  Fonte.prototype.linha = function (pos) {
    if (pos <= 0) return 1;
    var lo = 0, hi = this.nl.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (this.nl[mid] < pos) lo = mid + 1; else hi = mid; }
    return lo + 1;
  };
  Fonte.prototype.trecho = function (l1, l2) {
    l2 = Math.min(l2 || l1, this.linhas.length);
    var out = [];
    for (var l = Math.max(1, l1); l <= l2; l++) out.push({ n: l, t: this.linhas[l - 1] });
    return out;
  };

  function posicoes(corpo, re, base) {
    var out = [], m; re.lastIndex = 0;
    while ((m = re.exec(corpo))) { out.push(m.index + base); if (!m[0].length) re.lastIndex++; }
    return out;
  }

  function inicioInstrucao(t, pos) {
    return Math.max(t.lastIndexOf(';', pos - 1), t.lastIndexOf('{', pos - 1), t.lastIndexOf('}', pos - 1)) + 1;
  }

  function analisarCorpo(corpo, base, nomes) {
    var info = {
      chamadas: [], escritas: [], lacos: [], duracoes: [],
      emite: /\bemit\s+\w+/.test(corpo),
      usaTimestamp: /\bblock\s*\.\s*timestamp\b|\bnow\b/.test(corpo),
      txOrigin: posicoes(corpo, /\btx\s*\.\s*origin\b/g, base),
      selfdestruct: posicoes(corpo, /\bselfdestruct\s*\(/g, base),
      msgValueMaior: posicoes(corpo, /msg\s*\.\s*value\s*(>=|>)/g, base),
      msgValueExato: /msg\s*\.\s*value\s*==/.test(corpo),
      checaDono: RE_CHECA_DONO.test(corpo),
      temTeto: /\b(require|if)\s*\([^;{]*[<>]/.test(corpo),
      pausa: /\b_pause\s*\(/.test(corpo) || /\b(paused|pausado)\s*=\s*true/.test(corpo),
      despausa: /\b_unpause\s*\(/.test(corpo) || /\b(paused|pausado)\s*=\s*false/.test(corpo),
      emissorInterno: /\b(_pause|_unpause|_transferOwnership|_grantRole|_revokeRole|_upgradeTo\w*)\s*\(/.test(corpo),
      condicoes: []
    };
    var conds = [], mc, reC = /\b(?:require|if)\s*\(([^;{]*)/g;
    while ((mc = reC.exec(corpo))) conds.push(mc[1]);
    info.condicoes = nomes.filter(function (v) {
      var r = new RegExp('(?<![\\w.])' + esc(v) + '\\b');
      return conds.some(function (c) { return r.test(c); });
    });
    var reCh = /\.\s*(call|delegatecall|staticcall|transfer|send|transferFrom|safeTransfer|safeTransferFrom|sendValue)\s*(\{[^{}]*\})?\s*\(/g, m;
    while ((m = reCh.exec(corpo))) {
      var tipo = m[1], ps = m.index + m[0].length - 1, pe = casar(corpo, ps, '(', ')');
      var args = dividirArgs(corpo.slice(ps + 1, pe));
      var ini = inicioInstrucao(corpo, m.index), prefixo = corpo.slice(ini, m.index), natureza, destino;
      if ((tipo === 'transfer' || tipo === 'send') && args.length === 1) { natureza = 'eth_' + tipo; destino = prefixo; }
      else if (tipo === 'call') { natureza = (m[2] && m[2].indexOf('value') >= 0) ? 'call_valor' : 'call'; destino = prefixo; }
      else if (tipo === 'sendValue') { natureza = 'eth_sendValue'; destino = args[0] || ''; }
      else if (tipo === 'transferFrom' || tipo === 'safeTransferFrom') { natureza = 'token_' + tipo; destino = args[1] || ''; }
      else if (tipo === 'transfer' || tipo === 'safeTransfer') { natureza = 'token_' + tipo; destino = args[0] || ''; }
      else { natureza = tipo; destino = prefixo; }
      var todo = corpo.slice(ini, pe + 1);
      info.chamadas.push({
        pos: m.index + base, natureza: natureza,
        paraChamador: destino.indexOf('msg.sender') >= 0 || destino.indexOf('_msgSender()') >= 0,
        paraDono: RE_DONO.test(destino) && destino.indexOf('msg.sender') < 0,
        saldoTotal: /address\s*\(\s*this\s*\)\s*\.\s*balance|balanceOf\s*\(\s*address\s*\(\s*this\s*\)\s*\)/.test(todo),
        retornoUsado: /(?<![=!<>])=(?!=)/.test(prefixo) || prefixo.indexOf('require') >= 0 || /\bif\s*\(/.test(prefixo)
      });
    }
    var ponteiros = [], mp, reP = /\b([A-Za-z_]\w*)\s+storage\s+([A-Za-z_]\w*)\s*=/g;
    while ((mp = reP.exec(corpo))) ponteiros.push(mp[2]);
    nomes.concat(ponteiros).forEach(function (nome) {
      var e = esc(nome);
      var re = new RegExp('(?<![\\w.])' + e + '\\s*(?:' + IDX + '\\s*)*(?:\\.\\s*\\w+\\s*)*(?:=(?!=)|\\+=|-=|\\*=|/=|%=|\\|=|&=|\\+\\+|--)'
        + '|(?:\\+\\+|--)\\s*' + e + '\\b'
        + '|\\bdelete\\s+' + e + '\\b'
        + '|(?<![\\w.])' + e + '\\s*(?:' + IDX + '\\s*)*\\.\\s*(?:push|pop)\\s*\\(', 'g');
      var w;
      while ((w = re.exec(corpo))) {
        var tr = corpo.slice(w.index, w.index + w[0].length + 40);
        var zera = /^[^=;]*=\s*(0|false)\s*;/.test(tr) || tr.replace(/^\s+/, '').indexOf('delete') === 0;
        var im = new RegExp('^\\s*' + e + '\\s*\\[((?:[^\\[\\]]|\\[[^\\[\\]]*\\])*)\\]').exec(w[0]);
        info.escritas.push({ v: nome, pos: w.index + base, zera: zera, indice: im ? im[1].trim() : null, ponteiro: nomes.indexOf(nome) < 0 });
        if (!w[0].length) re.lastIndex++;
      }
    });
    var reL = /\b(for|while)\s*\(/g, l;
    while ((l = reL.exec(corpo))) {
      var pl = casar(corpo, l.index + l[0].length - 1, '(', ')'), cond = corpo.slice(l.index + l[0].length, pl);
      info.lacos.push({ pos: l.index + base, sobre: nomes.filter(function (v) { return new RegExp('\\b' + esc(v) + '\\b\\s*(\\[[^\\]]*\\])?\\s*\\.\\s*length').test(cond); }) });
    }
    var reD = /\b(\d[\d_]*)\s*(seconds|minutes|hours|days|weeks)\b/g, d;
    while ((d = reD.exec(corpo))) info.duracoes.push({ pos: d.index + base, texto: d[0] });
    return info;
  }

  var RE_FUNCAO_SRC = '\\b(?:function\\s+([A-Za-z_]\\w*)|(constructor|receive|fallback)|modifier\\s+([A-Za-z_]\\w*))\\s*\\(';

  function analisarFonte(F) {
    var L = F.limpo;
    var pr = /pragma\s+solidity\s+([^;]+);/.exec(L);
    var pragma = pr ? F.src.slice(pr.index + pr[0].indexOf(pr[1]), pr.index + pr[0].indexOf(pr[1]) + pr[1].length).trim() : null;
    var imports = [], mi, reI = /import\s+[^;]*?["']([^"']+)["']/g;
    while ((mi = reI.exec(F.src))) imports.push(mi[1]);
    var contratos = [], pos = 0, reC = /\b(abstract\s+contract|contract|interface|library)\s+([A-Za-z_]\w*)([^{;]*)\{/g;
    while (true) {
      reC.lastIndex = pos;
      var m = reC.exec(L);
      if (!m) break;
      var tipo = m[1].replace(/\s+/g, ' '), nome = m[2], herTxt = m[3].trim(), heranca = [];
      if (herTxt.indexOf('is') === 0) {
        dividirArgs(herTxt.slice(2)).forEach(function (p) { var h = /^\s*([A-Za-z_][\w.]*)/.exec(p); if (h) heranca.push(h[1]); });
      }
      var abre = m.index + m[0].length - 1, fecha = casar(L, abre);
      contratos.push(analisarContrato(F, tipo, nome, heranca, abre, fecha));
      pos = fecha + 1;
    }
    return { arquivo: F.nome, pragma: pragma, imports: imports, contratos: contratos };
  }

  function analisarContrato(F, tipo, nome, heranca, abre, fecha) {
    var L = F.limpo, corpo = L.slice(abre + 1, fecha), base = abre + 1;
    var trechos = [], p = 0, reF = new RegExp(RE_FUNCAO_SRC, 'g');
    while (true) {
      reF.lastIndex = p;
      var m = reF.exec(corpo);
      if (!m) break;
      var ps = m.index + m[0].length - 1, pe = casar(corpo, ps, '(', ')'), k = pe + 1;
      while (k < corpo.length && corpo[k] !== '{' && corpo[k] !== ';') k++;
      var fim = (k < corpo.length && corpo[k] === '{') ? casar(corpo, k) : k;
      trechos.push({ m: m, ps: ps, pe: pe, k: k, fim: fim });
      p = fim + 1;
    }
    var mask = corpo.split('');
    trechos.forEach(function (t) { for (var i = t.m.index; i <= Math.min(t.fim, mask.length - 1); i++) if (mask[i] !== '\n') mask[i] = ' '; });
    var reT = /\b(struct|enum)\s+[A-Za-z_]\w*\s*\{/g, s;
    while ((s = reT.exec(corpo))) { var fs = casar(corpo, s.index + s[0].length - 1); for (var i = s.index; i <= fs; i++) if (mask[i] !== '\n') mask[i] = ' '; }
    var resto = mask.join(''), estado = [], eventos = [], idx = 0;
    resto.split(';').forEach(function (parte) {
      var off = idx; idx += parte.length + 1;
      var txt = parte.trim();
      if (!txt) return;
      var primeira = txt.split(/\s+/)[0];
      if (primeira === 'event') { var ev = /event\s+(\w+)/.exec(txt); if (ev) eventos.push(ev[1]); return; }
      if (['using', 'error', 'pragma', 'import', 'type'].indexOf(primeira) >= 0) return;
      var mEq = /=(?!>)/.exec(txt);
      var semValor = (mEq ? txt.slice(0, mEq.index) : txt).trim();
      var mn = /([A-Za-z_]\w*)\s*$/.exec(semValor);
      if (!mn || (semValor.indexOf(' ') < 0 && semValor.indexOf('(') < 0)) return;
      var posV = base + off + (parte.length - parte.replace(/^\s+/, '').length);
      estado.push({ nome: mn[1], tipo: semValor.slice(0, mn.index).trim(), constante: /\b(constant|immutable)\b/.test(semValor), valor: mEq ? txt.slice(mEq.index + 1).trim() : null, linha: F.linha(posV) });
    });
    var nomesEstado = estado.filter(function (v) { return !v.constante; }).map(function (v) { return v.nome; });
    var modDef = {}, funcoes = [];
    trechos.forEach(function (t) {
      var m = t.m, nomeF = m[1] || m[2], nomeMod = m[3];
      var params = corpo.slice(t.ps + 1, t.pe), cab = corpo.slice(t.pe + 1, t.k);
      var temCorpo = t.k < corpo.length && corpo[t.k] === '{';
      var corpoF = temCorpo ? corpo.slice(t.k, t.fim + 1) : '';
      if (nomeMod) { modDef[nomeMod] = { checaDono: RE_CHECA_DONO.test(corpoF), pausa: /\b(paused|pausado)\b/.test(corpoF) }; return; }
      var h = cab.replace(/\breturns\s*\((?:[^()]|\([^()]*\))*\)/g, ' ').replace(/\boverride\s*\([^)]*\)/g, ' override ');
      var toks = [], mt, reTk = /([A-Za-z_]\w*)\s*(\((?:[^()]|\([^()]*\))*\))?/g;
      while ((mt = reTk.exec(h))) toks.push(mt[1]);
      var vis = toks.filter(function (x) { return ['public', 'external', 'internal', 'private'].indexOf(x) >= 0; })[0] || '';
      var mut = toks.filter(function (x) { return ['payable', 'view', 'pure'].indexOf(x) >= 0; })[0] || '';
      var mods = toks.filter(function (x) { return PALAVRAS.indexOf(x) < 0 && heranca.indexOf(x) < 0; });
      funcoes.push({
        nome: nomeF, linha: F.linha(base + m.index), linhaFim: F.linha(base + t.fim),
        parametros: params.replace(/\s+/g, ' ').trim(), visibilidade: vis, mutabilidade: mut, modificadores: mods,
        temCorpo: temCorpo, info: temCorpo ? analisarCorpo(corpoF, base + t.k, nomesEstado) : null
      });
    });
    funcoes.forEach(function (f) {
      var priv = f.modificadores.some(function (md) { return RE_MOD_PRIV.test(md) || (modDef[md] && modDef[md].checaDono); }) || !!(f.info && f.info.checaDono);
      f.privilegiada = priv && f.nome !== 'constructor';
      f.restritaOutra = !f.privilegiada && f.modificadores.some(function (md) { return md.toLowerCase().indexOf('only') === 0; });
      f.travadaNaPausa = f.modificadores.some(function (md) { return RE_MOD_PAUSA.test(md) || (modDef[md] && modDef[md].pausa); });
      f.reentranciaProtegida = f.modificadores.some(function (md) { return RE_MOD_REENT.test(md); });
      f.chamavelExternamente = f.visibilidade === 'public' || f.visibilidade === 'external' || f.nome === 'receive' || f.nome === 'fallback';
    });
    return montarContrato(F, tipo, nome, heranca, estado, eventos, funcoes, abre);
  }

  function montarContrato(F, tipo, nome, heranca, estado, eventos, funcoes, abre) {
    var sinais = [], controles = [], linhaC = F.linha(abre);
    function S(cod, linha, texto, extra) { sinais.push({ sinal: cod, linha: linha, evidencia: texto, extra: extra || {} }); }
    var c = { tipo: tipo, nome: nome, linha: linhaC, heranca: heranca, estado: estado, eventos: eventos, funcoes: funcoes, sinais: sinais, controles: controles };
    if (tipo === 'interface' || tipo === 'library') return c;
    var ativas = funcoes.filter(function (f) { return f.temCorpo && f.info; });
    var externas = ativas.filter(function (f) { return f.chamavelExternamente; });
    var priv = externas.filter(function (f) { return f.privilegiada; });
    var publicas = externas.filter(function (f) { return !f.privilegiada && !f.restritaOutra && f.mutabilidade !== 'view' && f.mutabilidade !== 'pure'; });
    var escritasPriv = {};
    priv.forEach(function (f) { f.info.escritas.forEach(function (e) { (escritasPriv[e.v] = escritasPriv[e.v] || []).push(f); }); });
    function semEvento(f) { return !f.info.emite && !f.info.emissorInterno; }

    priv.forEach(function (f) {
      var vals = uniq(f.info.escritas.filter(function (e) { return !e.ponteiro && RE_VALOR.test(e.v); }).map(function (e) { return e.v; }));
      if (!vals.length) return;
      var obs = [];
      obs.push(f.info.usaTimestamp ? 'usa block.timestamp: verificar se é agendamento' : 'efeito imediato (não usa block.timestamp)');
      if (!f.info.temTeto) obs.push('sem teto (nenhum require/if com < ou >)');
      if (semEvento(f)) obs.push('sem evento');
      S('PRIV_MUDA_VALOR', f.linha, f.nome + '() altera `' + vals.join('`, `') + '`; ' + obs.join('; '),
        { fn: f.nome, vars: vals, imediato: !f.info.usaTimestamp, semTeto: !f.info.temTeto });
    });
    var temPausa = heranca.some(function (h) { return h.indexOf('Pausable') >= 0; }) || ativas.some(function (f) { return f.info.pausa; });
    var paganChamador = publicas.filter(function (f) { return f.info.chamadas.some(function (ch) { return ch.paraChamador; }); });
    var recebem = publicas.filter(function (f) {
      return f.mutabilidade === 'payable' || f.nome === 'receive' || f.nome === 'fallback'
        || f.info.chamadas.some(function (ch) { return ch.natureza.indexOf('token_transferFrom') === 0 || ch.natureza.indexOf('token_safeTransferFrom') === 0; });
    });
    if (temPausa) {
      if (ativas.some(function (f) { return f.info.pausa; }) && !ativas.some(function (f) { return f.info.despausa; })) {
        var pf = ativas.filter(function (f) { return f.info.pausa; })[0];
        S('PAUSA_SEM_RETOMADA', pf.linha, pf.nome + '() pausa o contrato e nenhuma função chama _unpause(): a pausa não tem volta', { fn: pf.nome });
      }
      var travadas = publicas.filter(function (f) { return f.travadaNaPausa; });
      var uso = travadas.filter(function (f) { return recebem.indexOf(f) < 0; }).map(function (f) { return f.nome; });
      if (travadas.length) S('PAUSA_TRAVA_FUNCOES', travadas[0].linha, 'funções do usuário bloqueadas na pausa: ' + travadas.map(function (f) { return f.nome + '() (l. ' + f.linha + ')'; }).join(', '), { fns: travadas.map(function (f) { return f.nome; }), uso: uso });
      if (travadas.length && !uso.length && ativas.some(function (f) { return f.info.despausa; })) controles.push('A pausa só bloqueia novas compras (' + travadas.map(function (f) { return f.nome + '()'; }).join(', ') + ') e pode ser desfeita: uso legítimo, desde que a saída continue aberta.');
      paganChamador.forEach(function (f) {
        if (f.travadaNaPausa) S('SAIDA_TRAVADA_NA_PAUSA', f.linha, f.nome + '() devolve valor ao chamador mas fica bloqueada na pausa', { fn: f.nome });
        else controles.push(f.nome + '() devolve valor a quem chama e continua disponível com o contrato pausado.');
      });
    }
    if (recebem.length && !paganChamador.length) {
      S('SEM_SAIDA_CONSUMIDOR', recebem[0].linha, 'recebe valores em ' + recebem.map(function (f) { return f.nome + '() (l. ' + f.linha + ')'; }).join(', ')
        + '; nenhuma função pública sem privilégio devolve valor ao chamador. Funções examinadas: ' + externas.map(function (f) { return f.nome; }).join(', '), { fn: recebem[0].nome });
    }
    priv.forEach(function (f) {
      f.info.chamadas.forEach(function (ch) {
        if (ch.saldoTotal) S('SAQUE_SALDO_TOTAL', F.linha(ch.pos), f.nome + '() transfere todo o saldo do contrato', { fn: f.nome });
        else if (ch.paraDono) controles.push(f.nome + '() paga o dono sem levar o saldo inteiro: conferir se só alcança valores já liberados.');
      });
      var zera = f.info.escritas.filter(function (e) { return !e.ponteiro && e.indice && e.indice.indexOf('msg.sender') < 0; });
      if (RE_CONFISCO.test(f.nome) || zera.some(function (e) { return e.zera; })) {
        S('PRIV_ZERA_SALDO_DE_TERCEIRO', f.linha, f.nome + '() zera ou reduz `' + (uniq(zera.map(function (e) { return e.v; })).join(', ') || 'estado') + '` de outra conta', { fn: f.nome });
      }
      if (RE_TERCEIRO.test(f.nome)) S('DECISAO_DE_TERCEIRO', f.linha, f.nome + '() decide disputa ou depende de oráculo/árbitro', { fn: f.nome });
      if (semEvento(f) && (f.info.escritas.length || f.info.chamadas.length)) S('PRIV_SEM_EVENTO', f.linha, f.nome + '() muda estado ou move valor sem emitir evento', { fn: f.nome });
    });
    estado.forEach(function (v) {
      if (RE_BLOQUEIO.test(v.nome) && escritasPriv[v.nome]) {
        var travaSaida = paganChamador.some(function (f) { return f.info.condicoes.indexOf(v.nome) >= 0; });
        S('LISTA_DE_BLOQUEIO', v.linha, '`' + v.nome + '` é definida por ' + escritasPriv[v.nome].map(function (f) { return f.nome + '()'; }).join(', ') + (travaSaida ? '; a saída do consumidor depende dela' : ''),
          { fns: escritasPriv[v.nome].map(function (f) { return f.nome; }), v: v.nome, travaSaida: travaSaida });
      }
      if (RE_DADOS.test(v.nome)) S('DADOS_PESSOAIS_ON_CHAIN', v.linha, 'variável `' + v.nome + '` sugere dado pessoal gravado na cadeia', { v: v.nome });
    });
    var atualizavel = heranca.filter(function (h) { return /Upgradeable|Initializable|Proxy/.test(h); });
    var fnUpg = funcoes.filter(function (f) { return /^(upgradeTo|upgradeToAndCall|_authorizeUpgrade|setImplementation|initialize)$/.test(f.nome || ''); });
    if (atualizavel.length || fnUpg.some(function (f) { return f.nome !== 'initialize'; })) {
      S('ATUALIZAVEL', fnUpg.length ? fnUpg[fnUpg.length - 1].linha : linhaC, 'herda ' + (atualizavel.join(', ') || '-') + '; funções: ' + (fnUpg.map(function (f) { return f.nome + '() (l. ' + f.linha + ')'; }).join(', ') || '-'), {});
    }
    var donoUnico = heranca.some(function (h) { return h === 'Ownable' || h === 'OwnableUpgradeable'; }) && !heranca.some(function (h) { return /Ownable2Step|AccessControl|Timelock|Governor/.test(h); });
    if (donoUnico) S('DONO_UNICO', linhaC, 'controle por Ownable (uma única conta); renounceOwnership() herdada pode deixar o contrato sem dono', {});
    if (heranca.some(function (h) { return /Ownable2Step|AccessControl|Timelock|Governor/.test(h); })) controles.push('Controle de acesso por papéis, transferência em duas etapas ou atraso (' + heranca.filter(function (h) { return /Ownable2Step|AccessControl|Timelock|Governor/.test(h); }).join(', ') + ').');

    ativas.forEach(function (f) {
      var inf = f.info;
      var chv = inf.chamadas.filter(function (ch) { return ch.natureza !== 'staticcall'; });
      if (chv.length && !f.reentranciaProtegida) {
        var primeira = Math.min.apply(null, chv.map(function (ch) { return ch.pos; }));
        var depois = inf.escritas.filter(function (e) { return e.pos > primeira; });
        if (depois.length) {
          var nat = chv.filter(function (ch) { return ch.pos === primeira; })[0].natureza;
          S('ESCRITA_APOS_CHAMADA_EXTERNA', F.linha(primeira), f.nome + '(): chamada externa na l. ' + F.linha(primeira) + ' antes de alterar `' + depois[0].v + '` (l. ' + F.linha(depois[0].pos) + '); sem nonReentrant',
            { fn: f.nome, natureza: nat, paraChamador: chv.some(function (ch) { return ch.paraChamador; }) });
        }
      }
      if (chv.length && f.reentranciaProtegida && f.chamavelExternamente) controles.push(f.nome + '() tem proteção contra reentrância (' + f.modificadores.filter(function (md) { return RE_MOD_REENT.test(md); }).join(', ') + ').');
      inf.chamadas.forEach(function (ch) {
        if (ch.natureza === 'eth_transfer' || ch.natureza === 'eth_send') S('TRANSFER_OU_SEND', F.linha(ch.pos), f.nome + '() usa .' + ch.natureza.slice(4) + '() (limite de 2300 de gas)' + (ch.paraChamador ? ' para o chamador' : ''), { fn: f.nome, paraChamador: ch.paraChamador });
        if (ch.natureza.indexOf('call') === 0 && !ch.retornoUsado) S('RETORNO_DE_CALL_IGNORADO', F.linha(ch.pos), f.nome + '() faz .call sem verificar o retorno', { fn: f.nome });
        if ((ch.natureza === 'token_transfer' || ch.natureza === 'token_transferFrom') && !ch.retornoUsado) S('RETORNO_DE_TOKEN_IGNORADO', F.linha(ch.pos), f.nome + '() chama ' + ch.natureza.slice(6) + '() de token sem verificar o retorno (sem SafeERC20)', { fn: f.nome });
        if (ch.natureza === 'delegatecall') S('DELEGATECALL', F.linha(ch.pos), f.nome + '() usa delegatecall', { fn: f.nome });
      });
      inf.txOrigin.forEach(function (p) { S('TX_ORIGIN', F.linha(p), f.nome + '() usa tx.origin', { fn: f.nome }); });
      inf.selfdestruct.forEach(function (p) { S('SELFDESTRUCT', F.linha(p), f.nome + '() usa selfdestruct', { fn: f.nome }); });
      inf.lacos.forEach(function (lc) {
        if (lc.sobre.length && f.mutabilidade !== 'view' && f.mutabilidade !== 'pure') S('LACO_SOBRE_LISTA_CRESCENTE', F.linha(lc.pos), f.nome + '() percorre `' + lc.sobre[0] + '` inteira (custo cresce com o número de usuários)', { fn: f.nome });
      });
      if (f.mutabilidade === 'payable' && inf.msgValueMaior.length && !inf.chamadas.some(function (ch) { return ch.paraChamador; })) S('PAGAMENTO_ACIMA_SEM_TROCO', F.linha(inf.msgValueMaior[0]), f.nome + '() aceita msg.value maior que o devido e não devolve a diferença', { fn: f.nome });
      if (f.mutabilidade === 'payable' && inf.msgValueExato && !f.privilegiada) controles.push(f.nome + '() exige pagamento exato (msg.value ==): o comprador não paga mais que o preço vigente.');
    });
    publicas.forEach(function (f) {
      if (f.mutabilidade !== 'payable') return;
      var corpoTxt = F.limpoLinhas.slice(f.linha - 1, f.linhaFim).join('\n');
      var usadas = Object.keys(escritasPriv).filter(function (v) { return RE_VALOR.test(v) && new RegExp('\\b' + esc(v) + '\\b').test(corpoTxt); });
      if (usadas.length && !/max|limite|esperad|expected|slippage|teto/i.test(f.parametros)) S('COMPRA_SEM_PRECO_MAXIMO', f.linha, f.nome + '() usa `' + usadas[0] + '`, que o dono pode mudar, sem parâmetro de preço máximo', { fn: f.nome, exato: f.info.msgValueExato });
    });
    sinais.filter(function (s) { return s.sinal === 'PRIV_MUDA_VALOR' && !s.extra.imediato; }).forEach(function (s) {
      controles.push(s.extra.fn + '() usa block.timestamp ao mudar `' + s.extra.vars.join('`, `') + '`: parece agendamento; conferir se o aviso é suficiente.');
    });
    c.temPausa = temPausa;
    return c;
  }

  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function avisoPragma(pragma) {
    if (!pragma) return null;
    var m = /(\d+)\.(\d+)\.(\d+)/.exec(pragma);
    if (!m) return null;
    var av = [];
    if (+m[1] === 0 && +m[2] < 8) av.push('versão anterior a 0.8 (sem checagem automática de overflow)');
    if (/^\s*\^/.test(pragma) || pragma.indexOf('>') >= 0) av.push('versão flutuante');
    return av.join('; ') || null;
  }

  // ------------------------------------------------------------ rubrica: sinais → pontos violados
  var REMEDIOS = {
    R1: 'uint256 public constant AVISO = 48 hours;\nfunction agendarPreco(uint256 novo) external onlyOwner {\n    precoPendente = novo;\n    vigenciaPreco = block.timestamp + AVISO;\n    emit PrecoAgendado(novo, vigenciaPreco);\n}',
    R2: 'uint256 public constant TAXA_MAXIMA_BPS = 200; // 2%\nfunction definirTaxa(uint256 nova) external onlyOwner {\n    require(nova <= TAXA_MAXIMA_BPS, "acima do teto");\n    taxaBps = nova;\n    emit TaxaAlterada(nova);\n}',
    R3: 'function comprar(uint256 precoMaximo) external payable {\n    require(preco <= precoMaximo, "preco mudou");\n    require(msg.value >= preco, "valor insuficiente");\n    uint256 troco = msg.value - preco;\n    // ... registra a compra ...\n    if (troco > 0) { (bool ok, ) = msg.sender.call{value: troco}(""); require(ok); }\n}',
    R4: 'function arrepender(uint256 i) external nonReentrant {   // sem whenNotPaused\n    Compra storage c = compras[msg.sender][i];\n    require(!c.devolvida && block.timestamp <= c.data + 7 days, "fora do prazo");\n    c.devolvida = true;                                  // efeito antes\n    (bool ok, ) = msg.sender.call{value: c.valor}("");   // interação depois\n    require(ok, "falha no reembolso");\n}',
    R5: 'uint256 public constant PAUSA_MAXIMA = 7 days;\nuint256 public pausadoAte;\nfunction pausar() external onlyOwner { pausadoAte = block.timestamp + PAUSA_MAXIMA; _pause(); }\nfunction despausarAposPrazo() external { require(block.timestamp >= pausadoAte); _unpause(); }\n// funções de saída e resgate não usam whenNotPaused',
    R6: 'function sacar() external onlyOwner nonReentrant {\n    uint256 v = liberado;   // só compras fora do prazo de reembolso\n    liberado = 0;\n    (bool ok, ) = owner().call{value: v}("");\n    require(ok, "falha no saque");\n}',
    R7: 'event ContaRestrita(address indexed conta, string motivo, uint256 efeitoEm);\nfunction restringir(address conta, string calldata motivo) external onlyOwner {\n    efeitoRestricao[conta] = block.timestamp + 7 days; // prazo para contestar ou sair\n    emit ContaRestrita(conta, motivo, efeitoRestricao[conta]);\n}',
    R8: '// Dono = TimelockController com atraso maior que o prazo de saída,\n// anúncio do upgrade por evento e resgatar() funcionando durante o atraso.\n// Alternativa: contrato não atualizável.',
    R9: 'function resgatar() external nonReentrant {\n    uint256 valor = depositos[msg.sender];\n    depositos[msg.sender] = 0;                // efeito antes\n    token.safeTransfer(msg.sender, valor);    // interação depois (SafeERC20)\n}',
    CALL: '(bool ok, ) = payable(destino).call{value: valor}("");\nrequire(ok, "falha na transferencia");',
    SAFE: 'using SafeERC20 for IERC20;\ntoken.safeTransfer(destino, valor);',
    MULTI: '// Transferir o controle para um multisig (ex.: Safe) ou TimelockController\n// e remover/sobrescrever renounceOwnership() se o contrato depende do dono.'
  };

  function funcaoDaLinha(c, linha) {
    return c.funcoes.filter(function (f) { return f.linha <= linha && linha <= f.linhaFim; })[0];
  }
  function funcaoPorNome(c, nome) { return c.funcoes.filter(function (f) { return f.nome === nome; })[0]; }

  function gerarAchados(F, c) {
    var A = [];
    function add(o) { o.contrato = c.nome; A.push(o); }
    function faixa(f, alvo) {
      if (f) { var l2 = Math.min(f.linhaFim, f.linha + 7); return [f.linha, l2]; }
      return [alvo, alvo];
    }
    var porSinal = {};
    c.sinais.forEach(function (s) { (porSinal[s.sinal] = porSinal[s.sinal] || []).push(s); });
    function tem(n) { return !!porSinal[n]; }

    (porSinal.PRIV_MUDA_VALOR || []).filter(function (s) { return s.extra.imediato; }).forEach(function (s) {
      var f = funcaoPorNome(c, s.extra.fn), taxa = s.extra.vars.some(function (v) { return RE_TAXA.test(v); });
      if (taxa) add({ tipo: 'CDC', risco: s.extra.semTeto ? 'alto' : 'médio', titulo: 'Taxa alterável pelo dono' + (s.extra.semTeto ? ', sem teto' : ''), linhas: faixa(f, s.linha),
        fato: s.extra.fn + '() muda `' + s.extra.vars.join('`, `') + '` na hora' + (s.extra.semTeto ? ', sem limite máximo' : '') + '.',
        enquadramento: 'Pode configurar variação unilateral de preço e desvantagem exagerada (art. 51, X e IV, CDC) e exigência de vantagem manifestamente excessiva (art. 39, V).',
        efeito: 'Se a taxa incide sobre valores já depositados, o dono pode aumentá-la a qualquer momento' + (s.extra.semTeto ? '. Sem teto, ela pode chegar a 100% ou travar a saída.' : '.'),
        remedio: REMEDIOS.R2 });
      else add({ tipo: 'CDC', risco: 'médio', titulo: 'Preço ou condição alterável pelo dono com efeito imediato', linhas: faixa(f, s.linha),
        fato: s.extra.fn + '() muda `' + s.extra.vars.join('`, `') + '` no mesmo bloco, sem aviso' + (s.extra.semTeto ? ' e sem limite' : '') + '.',
        enquadramento: 'Mudar o preço de vendas futuras é liberdade de oferta. Se a mudança alcança o que já foi contratado ou contraria o preço anunciado, pode configurar variação unilateral (art. 51, X e XIII, CDC) e descumprimento da oferta (arts. 30 e 35).',
        efeito: 'Sem aviso público, quem está comprando pode encontrar um valor diferente do anunciado.',
        remedio: REMEDIOS.R1 });
    });
    if (tem('SEM_SAIDA_CONSUMIDOR')) {
      var s1 = porSinal.SEM_SAIDA_CONSUMIDOR[0], f1 = funcaoPorNome(c, s1.extra.fn);
      add({ tipo: 'CDC', risco: 'alto', titulo: 'Sem arrependimento nem reembolso no contrato', linhas: faixa(f1, s1.linha),
        fato: 'O contrato recebe valores, mas nenhuma função que o consumidor possa chamar devolve valor a ele. ' + s1.evidencia.split('; ').slice(1).join('; '),
        enquadramento: 'Pode afastar o direito de arrependimento em 7 dias (art. 49 e parágrafo único, CDC) e subtrair a opção de reembolso (art. 51, II). Em venda pela internet, o arrependimento deveria poder ser exercido pela mesma ferramenta da contratação (Decreto 7.962/2013, art. 5º, §1º).',
        efeito: 'Uma chamada a função que não existe é revertida pela rede: o direito existe na lei, mas o contrato não devolve o valor.',
        remedio: REMEDIOS.R4 });
    }
    (porSinal.SAIDA_TRAVADA_NA_PAUSA || []).forEach(function (s) {
      add({ tipo: 'CDC', risco: 'alto', titulo: 'Saída do consumidor bloqueada na pausa', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha),
        fato: s.evidencia + '.', enquadramento: 'Pode configurar cancelamento unilateral sem igual direito ao consumidor e subtração do reembolso (art. 51, XI e II, CDC).',
        efeito: 'Com o contrato pausado pelo fornecedor, o consumidor não consegue reaver o que é seu.', remedio: REMEDIOS.R5 });
    });
    if (tem('PAUSA_TRAVA_FUNCOES') && (porSinal.PAUSA_TRAVA_FUNCOES[0].extra.uso.length || tem('PAUSA_SEM_RETOMADA'))) {
      var sp = porSinal.PAUSA_TRAVA_FUNCOES[0];
      add({ tipo: 'CDC', risco: tem('PAUSA_SEM_RETOMADA') ? 'alto' : 'médio', titulo: 'Pausa do fornecedor trava funções do consumidor', linhas: faixa(funcaoPorNome(c, sp.extra.fns[0]), sp.linha),
        fato: 'Ficam bloqueadas na pausa: ' + sp.extra.fns.map(function (n) { return n + '()'; }).join(', ') + '.',
        enquadramento: 'Pausar novas vendas é legítimo. Travar o uso ou a transferência do que já foi pago pode configurar cancelamento unilateral sem igual direito ao consumidor e desvantagem exagerada (art. 51, XI e IV, CDC).',
        efeito: 'Enquanto durar a pausa, o consumidor não consegue usar ou transferir o que comprou.', remedio: REMEDIOS.R5 });
    }
    if (tem('PAUSA_SEM_RETOMADA')) {
      var sr = porSinal.PAUSA_SEM_RETOMADA[0];
      add({ tipo: 'CDC', risco: tem('PAUSA_TRAVA_FUNCOES') ? 'alto' : 'médio', titulo: 'Pausa sem função de retomar', linhas: faixa(funcaoPorNome(c, sr.extra.fn), sr.linha),
        fato: sr.evidencia + '.', enquadramento: 'Pode configurar termo deixado ao exclusivo critério do fornecedor (art. 39, XII, CDC) e cancelamento unilateral (art. 51, XI).',
        efeito: 'Uma vez pausado, o contrato não volta a funcionar: o que estiver travado fica travado para sempre.', remedio: REMEDIOS.R5 });
    }
    (porSinal.SAQUE_SALDO_TOTAL || []).forEach(function (s) {
      add({ tipo: 'CDC', risco: 'alto', titulo: 'Dono pode retirar todo o saldo do contrato', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha),
        fato: s.evidencia + ', sem separar valores ainda reembolsáveis ou depósitos de consumidores.',
        enquadramento: 'Pode configurar subtração da opção de reembolso e desvantagem exagerada (art. 51, II e IV, CDC); se o saldo é de depósitos, também defeito do serviço (art. 14).',
        efeito: 'O saldo inclui valores de consumidores que ainda podem ter direito a reembolso ou resgate.', remedio: REMEDIOS.R6 });
    });
    (porSinal.PRIV_ZERA_SALDO_DE_TERCEIRO || []).forEach(function (s) {
      add({ tipo: 'CDC', risco: 'alto', titulo: 'Dono pode zerar saldo, pontos ou ingressos de outra pessoa', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha),
        fato: s.evidencia + ', sem devolução do valor pago.',
        enquadramento: 'Pode configurar obrigação iníqua e restrição a direito inerente ao contrato (art. 51, IV e §1º, II, CDC) e, sem devolução, subtração do reembolso (art. 51, II).',
        efeito: 'O consumidor perde o que comprou ou acumulou por decisão unilateral, sem motivo registrado.', remedio: REMEDIOS.R7 });
    });
    (porSinal.LISTA_DE_BLOQUEIO || []).forEach(function (s) {
      add({ tipo: 'CDC', risco: s.extra.travaSaida ? 'alto' : 'médio', titulo: 'Bloqueio de conta pelo dono, sem motivo nem prazo', linhas: faixa(funcaoPorNome(c, s.extra.fns[0]), s.linha),
        fato: s.evidencia + '.',
        enquadramento: 'Pode configurar desvantagem exagerada e cancelamento unilateral (art. 51, IV e XI, CDC) e falta de informação sobre as hipóteses de bloqueio (art. 6º, III). Há usos legítimos, como ordem judicial ou fraude comprovada, mas eles exigem motivo, prazo e contestação.',
        efeito: s.extra.travaSaida ? 'A função de saída exige que a conta não esteja bloqueada: bloqueado, o consumidor não consegue reaver o que é seu.' : 'O consumidor bloqueado deixa de usar o serviço sem saber por quê.',
        remedio: REMEDIOS.R7 });
    });
    if (tem('ATUALIZAVEL')) {
      var sa = porSinal.ATUALIZAVEL[0];
      add({ tipo: 'CDC', risco: tem('DONO_UNICO') ? 'alto' : 'médio', titulo: 'Contrato atualizável: as regras podem mudar depois', linhas: [sa.linha, sa.linha],
        fato: 'O contrato ' + sa.evidencia + '.',
        enquadramento: 'Pode configurar modificação unilateral do conteúdo após a celebração (art. 51, XIII, CDC) e impedir o conhecimento prévio do que vai valer (art. 46).',
        efeito: 'Tudo o que o código diz hoje pode ser trocado por decisão do dono. Guarde o hash da versão analisada como prova.', remedio: REMEDIOS.R8 });
    }
    (porSinal.DECISAO_DE_TERCEIRO || []).forEach(function (s) {
      add({ tipo: 'CDC', risco: 'médio', titulo: 'Decisão sobre valores tomada por oráculo, árbitro ou DAO', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha),
        fato: s.evidencia + '.', enquadramento: 'Pode configurar arbitragem compulsória e transferência de responsabilidade a terceiros (art. 51, VII e III, CDC).',
        efeito: 'O consumidor fica sujeito a uma decisão sem recurso dentro do contrato.', remedio: '// Decisão contestável, sem exclusividade, com prazo e sem afastar o direito de ação.' });
    });
    if (tem('DADOS_PESSOAIS_ON_CHAIN')) {
      var sd = porSinal.DADOS_PESSOAIS_ON_CHAIN[0];
      add({ tipo: 'CDC', risco: 'médio', titulo: 'Dado pessoal gravado na cadeia', linhas: [sd.linha, sd.linha], fato: sd.evidencia + '.',
        enquadramento: 'A imutabilidade conflita com os direitos do titular, como a eliminação de dados (LGPD, art. 18).',
        efeito: 'O dado fica público e não pode ser apagado.', remedio: '// Gravar só um hash com salt ou identificador pseudônimo; os dados ficam fora da cadeia.' });
    }
    if (tem('PRIV_SEM_EVENTO')) {
      var fs = porSinal.PRIV_SEM_EVENTO.map(function (s) { return s.extra.fn; });
      add({ tipo: 'CDC', risco: 'baixo', titulo: 'Atos do dono sem aviso público', linhas: [porSinal.PRIV_SEM_EVENTO[0].linha, porSinal.PRIV_SEM_EVENTO[0].linha],
        fato: 'Mudam estado ou movem valor sem emitir evento: ' + fs.map(function (n) { return n + '()'; }).join(', ') + '.',
        enquadramento: 'Pode reforçar a falta de informação adequada e clara (art. 6º, III, CDC).',
        efeito: 'O consumidor não tem como acompanhar, pela rede, quando o dono muda as regras ou move valores.', remedio: 'event CondicaoAlterada(string campo, uint256 valor);\n// emitir em toda mudança de preço, taxa, pausa, bloqueio e saque' });
    }
    // segurança
    if (tem('DONO_UNICO')) add({ tipo: 'Segurança', risco: 'médio', titulo: 'Controle por uma única conta', linhas: [c.linha, c.linha],
      fato: 'O contrato herda Ownable: uma única conta concentra os poderes do dono. renounceOwnership() herdada pode deixar o contrato sem dono.',
      enquadramento: 'Agrava os demais achados. Se a chave for perdida ou roubada, o dano pode configurar defeito do serviço (art. 14, CDC).',
      efeito: 'Perda ou roubo da chave pode travar o contrato ou levar os valores dos consumidores.', remedio: REMEDIOS.MULTI });
    (porSinal.ESCRITA_APOS_CHAMADA_EXTERNA || []).forEach(function (s) {
      var eth = s.extra.natureza.indexOf('eth_') === 0 || s.extra.natureza.indexOf('call') === 0;
      add({ tipo: 'Segurança', risco: eth ? 'alto' : 'médio', titulo: 'Pagamento antes de atualizar o saldo (reentrância)', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha),
        fato: s.evidencia + '.', enquadramento: 'Se a falha permitir drenar valores, pode configurar defeito do serviço (art. 14, §1º, CDC).',
        efeito: eth ? 'Um contrato atacante pode chamar de novo antes do saldo ser zerado e levar os valores de todos.' : 'Com ERC-20 comum o risco cai, mas um token com callback permitiria chamar de novo antes de zerar o saldo.',
        remedio: REMEDIOS.R9 });
    });
    (porSinal.TRANSFER_OU_SEND || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: s.extra.paraChamador ? 'alto' : 'baixo', titulo: s.extra.paraChamador ? 'Reembolso pode falhar para carteiras-contrato' : 'Uso de transfer/send',
        linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: s.extra.paraChamador ? 'O direito existe, mas a devolução pode não executar: pode configurar defeito do serviço (art. 14, CDC).' : 'Afeta o próprio dono: se ele usar um multisig, o saque pode falhar e o valor ficar preso.',
        efeito: s.extra.paraChamador ? 'Quem usa multisig ou smart wallet pode não receber o reembolso.' : 'Valores podem ficar presos no contrato.', remedio: REMEDIOS.CALL });
    });
    var retornos = (porSinal.RETORNO_DE_CALL_IGNORADO || []).concat(porSinal.RETORNO_DE_TOKEN_IGNORADO || []);
    if (retornos.length) {
      var r0 = retornos[0];
      add({ tipo: 'Segurança', risco: 'médio', titulo: 'Retorno da transferência não verificado', linhas: faixa(funcaoPorNome(c, r0.extra.fn), r0.linha),
        fato: retornos.map(function (s) { return s.evidencia + ' (l. ' + s.linha + ')'; }).join('; ') + '.',
        enquadramento: 'Pode configurar defeito do serviço se o contrato registrar um pagamento que não aconteceu (art. 14, CDC).',
        efeito: 'O contrato pode considerar pago ou depositado um valor que não chegou.', remedio: r0.sinal === 'RETORNO_DE_TOKEN_IGNORADO' ? REMEDIOS.SAFE : REMEDIOS.CALL });
    }
    (porSinal.TX_ORIGIN || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: 'médio', titulo: 'Uso de tx.origin', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: 'Usado para autenticar, permite phishing; usado para exigir carteira pessoal, exclui quem usa carteira-contrato do serviço pago.',
        efeito: 'Perda de controle da conta ou consumidor impedido de usar o que pagou.', remedio: '// Usar msg.sender.' });
    });
    (porSinal.SELFDESTRUCT || []).concat(porSinal.DELEGATECALL || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: s.sinal === 'SELFDESTRUCT' ? 'alto' : 'médio', titulo: s.sinal === 'SELFDESTRUCT' ? 'Contrato pode ser destruído' : 'Uso de delegatecall', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: 'Pode configurar defeito do serviço se o código ou os fundos sumirem (art. 14, CDC).', efeito: 'Código ou fundos podem ser trocados ou desaparecer.', remedio: '// Remover; se inevitável, colocar atrás de timelock.' });
    });
    (porSinal.LACO_SOBRE_LISTA_CRESCENTE || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: 'médio', titulo: 'Laço sobre lista que cresce com os usuários', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: 'Se for a função de saída ou de reembolso, a falha pode configurar defeito do serviço (art. 14, CDC).',
        efeito: 'Com muitos usuários, a função passa do limite de gas e para de funcionar.', remedio: '// Contabilidade por usuário e saque individual, sem percorrer a lista inteira.' });
    });
    (porSinal.PAGAMENTO_ACIMA_SEM_TROCO || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: 'médio', titulo: 'Pagamento acima do preço sem troco', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: 'Pode configurar cobrança indevida, com repetição em dobro (art. 42, parágrafo único, CDC).', efeito: 'O consumidor paga mais do que viu e não recebe a diferença.', remedio: REMEDIOS.R3 });
    });
    (porSinal.COMPRA_SEM_PRECO_MAXIMO || []).forEach(function (s) {
      add({ tipo: 'Segurança', risco: s.extra.exato ? 'baixo' : 'médio', titulo: 'Compra sem preço máximo', linhas: faixa(funcaoPorNome(c, s.extra.fn), s.linha), fato: s.evidencia + '.',
        enquadramento: s.extra.exato ? 'Como o pagamento é exato, a compra reverte se o preço mudar: o consumidor não paga a mais, mas pode perder a compra.' : 'Pode levar a cobrança diferente da oferta (arts. 30 e 39, X, CDC).',
        efeito: s.extra.exato ? 'A transação do comprador falha se o dono mudar o preço no meio do caminho.' : 'O consumidor pode pagar mais do que viu na tela.', remedio: REMEDIOS.R3 });
    });
    return A;
  }

  var ORDEM = { alto: 0, 'médio': 1, baixo: 2 };

  function analisar(nome, codigo) {
    var F = new Fonte(nome, codigo);
    var r = analisarFonte(F);
    var achados = [], controles = [];
    r.contratos.forEach(function (c) {
      if (c.tipo === 'interface' || c.tipo === 'library') return;
      achados = achados.concat(gerarAchados(F, c));
      controles = controles.concat(c.controles.map(function (t) { return { contrato: c.nome, texto: t }; }));
    });
    var aviso = avisoPragma(r.pragma);
    if (aviso) achados.push({ contrato: '', tipo: 'Segurança', risco: 'baixo', titulo: 'Versão do compilador', linhas: [1, Math.min(3, F.linhas.length)], fato: 'pragma `' + r.pragma + '`: ' + aviso + '.', enquadramento: 'Normalmente baixo; importa para reproduzir a versão analisada.', efeito: 'Build não reproduzível ou overflow silencioso (antes de 0.8).', remedio: 'pragma solidity 0.8.24; // versão fixa' });
    achados.sort(function (a, b) { return ORDEM[a.risco] - ORDEM[b.risco] || (a.tipo === b.tipo ? 0 : a.tipo === 'CDC' ? -1 : 1); });
    var cdc = 0, seg = 0;
    achados.forEach(function (a) { a.id = (a.tipo === 'CDC' ? 'C' + (++cdc) : 'S' + (++seg)); });
    achados.sort(function (a, b) { return ORDEM[a.risco] - ORDEM[b.risco]; });
    return { F: F, r: r, achados: achados, controles: controles };
  }

  // ------------------------------------------------------------ diagramas (porta do diagramas.py)
  var SINAIS_GRAVES = ['SAQUE_SALDO_TOTAL', 'PRIV_ZERA_SALDO_DE_TERCEIRO', 'LISTA_DE_BLOQUEIO', 'ATUALIZAVEL', 'PAUSA_SEM_RETOMADA'];
  var ESTILOS = [
    'classDef dono fill:#FDE2C4,stroke:#B5562E,color:#3A1F0F,stroke-width:2px',
    'classDef consumidor fill:#D6E6FA,stroke:#2463A8,color:#0F2540,stroke-width:2px',
    'classDef grave fill:#F9D3CE,stroke:#C4302A,color:#4A0F0B,stroke-width:2px',
    'classDef saida fill:#D3F0DD,stroke:#1F7A45,color:#0D3320,stroke-width:2px',
    'classDef neutra fill:#EEF2F6,stroke:#7D8794,color:#1E2A36',
    'classDef estado fill:#FFF6D6,stroke:#B88A12,color:#3A2C05',
    'classDef alerta fill:#FFFFFF,stroke:#C4302A,color:#8E1F1A,stroke-width:2px,stroke-dasharray:5 3'
  ].map(function (s) { return '    ' + s; }).join('\n');
  function rot(t) { return '"' + String(t).replace(/"/g, "'").replace(/[<>]/g, '') + '"'; }

  function funcoesGraves(c) {
    var nomes = {};
    c.sinais.forEach(function (s) {
      var g = SINAIS_GRAVES.indexOf(s.sinal) >= 0 || (s.sinal === 'PRIV_MUDA_VALOR' && s.extra.imediato);
      if (g) c.funcoes.forEach(function (f) { if (s.evidencia.indexOf(f.nome + '()') >= 0) nomes[f.nome] = 1; });
    });
    return nomes;
  }
  function varsDoDono(c) {
    var v = {};
    c.funcoes.forEach(function (f) { if (f.privilegiada && f.info) f.info.escritas.forEach(function (e) { if (!e.ponteiro) v[e.v] = 1; }); });
    return v;
  }

  function diagramaPoderes(c) {
    var ext = c.funcoes.filter(function (f) { return f.chamavelExternamente && f.mutabilidade !== 'view' && f.mutabilidade !== 'pure' && f.nome !== 'constructor'; });
    if (!ext.length) return null;
    var graves = funcoesGraves(c), L = ['flowchart LR', '    D([' + rot('Fornecedor / dono') + ']):::dono', '    C([' + rot('Consumidor / qualquer pessoa') + ']):::consumidor'], vars = {}, nv = 0;
    ext.forEach(function (f, i) {
      var info = f.info || { chamadas: [], escritas: [] }, extra = [];
      if (f.modificadores.indexOf('initializer') >= 0) extra.push('só uma vez (initializer)');
      if (f.travadaNaPausa) extra.push('travada na pausa');
      if (info.chamadas.some(function (ch) { return ch.paraChamador; })) extra.push('devolve valor a quem chama');
      if (info.chamadas.some(function (ch) { return ch.saldoTotal; })) extra.push('leva o saldo inteiro');
      var txt = '"' + f.nome + '()<br/>l. ' + f.linha + extra.map(function (e) { return '<br/>' + e; }).join('') + '"';
      if (f.privilegiada) L.push('    D --> f' + i + '[' + txt + ']:::' + (graves[f.nome] ? 'grave' : 'neutra'));
      else L.push('    C --> f' + i + '[' + txt + ']:::' + (info.chamadas.some(function (ch) { return ch.paraChamador; }) ? 'saida' : 'neutra'));
      uniq(info.escritas.filter(function (e) { return !e.ponteiro; }).map(function (e) { return e.v; })).sort().forEach(function (v) {
        if (!vars[v]) { vars[v] = 'v' + (nv++); L.push('    ' + vars[v] + '[(' + rot(v) + ')]:::estado'); }
        L.push('    f' + i + ' -.-> ' + vars[v]);
      });
    });
    L.push(ESTILOS);
    return L.join('\n');
  }

  function fluxoDinheiro(c) {
    var funcs = c.funcoes.filter(function (f) { return f.info && f.chamavelExternamente; }), doDono = varsDoDono(c);
    var ent = [], cons = [], dono = [], outros = [];
    funcs.forEach(function (f) {
      var chs = f.info.chamadas;
      if (!f.privilegiada && (f.mutabilidade === 'payable' || chs.some(function (ch) { return /^token_(safeT|t)ransferFrom/.test(ch.natureza); }))) ent.push(f);
      chs.forEach(function (ch) {
        if (/^token_(safeT|t)ransferFrom/.test(ch.natureza)) return;
        if (ch.paraChamador) cons.push({ f: f, ch: ch }); else if (ch.paraDono) dono.push({ f: f, ch: ch }); else if (ch.natureza !== 'staticcall') outros.push({ f: f, ch: ch });
      });
    });
    function cond(f) {
      var p = [], dep = f.info.condicoes.filter(function (v) { return doDono[v]; });
      if (dep.length) p.push('depende de ' + dep.join(', ') + ', que o dono altera');
      if (f.travadaNaPausa) p.push('travada na pausa');
      return p;
    }
    return { ent: ent, cons: cons, dono: dono, outros: outros, cond: cond };
  }

  function diagramaDinheiro(c) {
    var d = fluxoDinheiro(c);
    if (!(d.ent.length || d.cons.length || d.dono.length || d.outros.length)) return null;
    var L = ['flowchart LR', '    C([' + rot('Consumidor') + ']):::consumidor', '    K[(' + rot('Saldo do contrato') + ')]:::estado', '    D([' + rot('Fornecedor / dono') + ']):::dono'];
    d.ent.forEach(function (f) { L.push('    C -->|' + rot(f.nome + '() paga' + d.cond(f).map(function (x) { return ' · ' + x; }).join('')) + '| K'); });
    d.dono.forEach(function (x) { L.push('    K ==>|' + rot(x.f.nome + '()' + (x.ch.saldoTotal ? ' · saldo inteiro' : '')) + '| D'); });
    d.cons.forEach(function (x) { L.push('    K -->|' + rot(x.f.nome + '()' + d.cond(x.f).map(function (y) { return ' · ' + y; }).join('')) + '| C'); });
    d.outros.forEach(function (x, i) { L.push('    T' + i + '([' + rot('Destino informado na chamada') + ']):::neutra'); L.push('    K -->|' + rot(x.f.nome + '()') + '| T' + i); });
    if (d.ent.length && !d.cons.length) { L.push('    X["Nenhuma função devolve<br/>valor ao consumidor"]:::alerta'); L.push('    K -.- X'); }
    L.push(ESTILOS);
    return L.join('\n');
  }

  function lista(nomes) {
    nomes = uniq(nomes).map(function (n) { return n + '()'; });
    if (nomes.length <= 1) return nomes.join('');
    return nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
  }

  function leituraPoderes(c) {
    var ext = c.funcoes.filter(function (f) { return f.chamavelExternamente && f.mutabilidade !== 'view' && f.mutabilidade !== 'pure' && f.nome !== 'constructor'; });
    var priv = ext.filter(function (f) { return f.privilegiada; }), graves = funcoesGraves(c);
    var gr = priv.filter(function (f) { return graves[f.nome]; }).map(function (f) { return f.nome; });
    var pub = ext.filter(function (f) { return !f.privilegiada; }), trav = pub.filter(function (f) { return f.travadaNaPausa; }).map(function (f) { return f.nome; });
    var t = 'O dono controla ' + priv.length + (priv.length === 1 ? ' função' : ' funções');
    t += gr.length ? '; ' + (gr.length === 1 ? 'esta pode' : 'estas podem') + ' atingir o consumidor: ' + lista(gr) + '. ' : ', nenhuma marcada como grave. ';
    t += 'O consumidor chama ' + pub.length + (pub.length === 1 ? ' função' : ' funções');
    t += trav.length ? ', e ' + lista(trav) + (trav.length === 1 ? ' fica travada' : ' ficam travadas') + ' quando o dono pausa o contrato.' : '.';
    return t;
  }

  function leituraDinheiro(c) {
    var d = fluxoDinheiro(c);
    if (!(d.ent.length || d.cons.length || d.dono.length)) return 'O contrato não recebe nem paga valores diretamente.';
    var t = d.ent.length ? 'O dinheiro entra por ' + lista(d.ent.map(function (f) { return f.nome; })) + '. ' : '';
    if (d.cons.length) {
      var cs = d.cons.map(function (x) { var cd = d.cond(x.f); return x.f.nome + '()' + (cd.length ? ' (' + cd.join('; ') + ')' : ''); });
      t += 'Volta ao consumidor por ' + uniq(cs).join(', ') + '. ';
    } else if (d.ent.length) t += 'Nenhuma função devolve valor ao consumidor. ';
    if (d.dono.length) t += 'O dono retira por ' + lista(d.dono.map(function (x) { return x.f.nome; })) + (d.dono.some(function (x) { return x.ch.saldoTotal; }) ? ', com o saldo inteiro.' : '.');
    return t.trim();
  }

  return {
    analisar: analisar, diagramaPoderes: diagramaPoderes, diagramaDinheiro: diagramaDinheiro,
    leituraPoderes: leituraPoderes, leituraDinheiro: leituraDinheiro, avisoPragma: avisoPragma, Fonte: Fonte
  };
})();
if (typeof module !== 'undefined') module.exports = Nucleo;
