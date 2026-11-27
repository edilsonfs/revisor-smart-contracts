"""Gera ../privacidade.html (política de privacidade do Laboratório de Smart Contracts).

Uso (na pasta do projeto):  python -I fonte/privacidade.py
"""
import os
import sys

FONTE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, FONTE)
import comum  # noqa: E402

VERSAO = "27 de novembro de 2026"
EMAIL = "contato@lexcode.tech"

TOKENS = """:root {
  --bg: #EEF1EF; --surface: #FFFFFF; --surface-2: #F5F7F5; --ink: #151A21; --muted: #5B6560; --line: #CCD3CD;
  --accent: #0E7A68; --accent-soft: #DCEFEA; --seal: #946A1E; --seal-on-ink: #E6C06A;
  --radius: 3px;
  --font-display: 'Newsreader', Georgia, 'Times New Roman', serif;
  --font-body: 'IBM Plex Sans', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #12161A; --surface: #1A1F24; --surface-2: #20262C; --ink: #E9ECE7; --muted: #8B948D; --line: #2B3238;
    --accent: #39D3BA; --accent-soft: #133A34; --seal: #D3AC52; --seal-on-ink: #7C581A;
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --bg: #12161A; --surface: #1A1F24; --surface-2: #20262C; --ink: #E9ECE7; --muted: #8B948D; --line: #2B3238;
  --accent: #39D3BA; --accent-soft: #133A34; --seal: #D3AC52; --seal-on-ink: #7C581A;
  color-scheme: dark;
}"""

CSS = TOKENS + """
* { box-sizing: border-box; }
body { background: var(--bg); color: var(--ink); font-family: var(--font-body); font-size: 16px; line-height: 1.6;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 26px 48px; }
.wrap { max-width: 1180px; margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
.lab-main { display: flex; flex-direction: column; gap: 30px; max-width: 760px; }
h1, h2 { font-family: var(--font-display); font-weight: 600; margin: 0; text-wrap: balance; }
h1 { font-size: clamp(2.1rem, 4.6vw, 3rem); letter-spacing: -0.012em; line-height: 1.05; }
h2 { font-size: 1.45rem; line-height: 1.2; }
p, ul { margin: 0; }
a { color: var(--accent); text-underline-offset: 3px; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.eyebrow { font: 500 .74rem/1.2 var(--font-mono); letter-spacing: .09em; text-transform: uppercase; color: var(--seal); }
.topo { display: flex; flex-direction: column; gap: 10px; }
.versao { color: var(--muted); font-size: .92rem; }
.resumo { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 18px 20px; display: flex; flex-direction: column; gap: 10px; }
.resumo h2 { font-size: 1.15rem; }
.resumo ul, .secao ul { padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
.secao { display: flex; flex-direction: column; gap: 12px; }
.secao h2 .n { font: 500 .8rem/1 var(--font-mono); color: var(--seal); margin-right: 10px; vertical-align: middle; }
.secao p { max-width: 70ch; }
.tabela { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
table { border-collapse: collapse; width: 100%; min-width: 680px; font-size: .9rem; line-height: 1.45; }
th, td { text-align: left; vertical-align: top; padding: 10px 12px; border-bottom: 1px solid var(--line); }
tbody tr:last-child td { border-bottom: 0; }
thead th { font: 600 .74rem/1.2 var(--font-body); letter-spacing: .05em; text-transform: uppercase; color: var(--muted); background: var(--surface-2); }
td:first-child { font-weight: 600; }
.destaque { background: var(--accent-soft); border-radius: var(--radius); padding: 12px 14px; }
""" + comum.CSS

LINK_PRIV = comum.URL_REVISOR + "privacidade"

CORPO = f"""<div class="wrap">
{comum.barra(0)}
<main id="conteudo" class="lab-main">
  <header class="topo">
    <p class="eyebrow">Laboratório de Smart Contracts</p>
    <h1>Política de privacidade</h1>
    <p class="versao">Versão de {VERSAO}. Vale para <a href="{comum.URL_PREDIO}">smart.lexcode.tech</a> e <a href="{comum.URL_REVISOR}">revisor.lexcode.tech</a>.</p>
  </header>

  <section class="resumo" aria-labelledby="hResumo">
    <h2 id="hResumo">Em resumo</h2>
    <ul>
      <li>As duas páginas não usam cookies nem ferramentas de rastreamento ou publicidade.</li>
      <li>No Revisor, a análise automática e os diagramas são feitos no seu navegador: o código que você carrega não é enviado a ninguém.</li>
      <li>O código só sai do seu computador se você clicar em “Pedir parecer completo”. Ele passa pelo nosso servidor sem ser gravado e segue para o DeepSeek, na China, que gera o parecer.</li>
      <li>Guardamos registros técnicos de acesso (endereço IP, data e hora, página acessada e navegador) para manter o serviço seguro.</li>
    </ul>
  </section>

  <section class="secao" aria-labelledby="h1s">
    <h2 id="h1s"><span class="n">1.</span>Quem é o controlador</h2>
    <p>O controlador dos dados pessoais tratados nestas páginas é <strong>Edilson Ferreira da Silva</strong>, responsável pela Lexcode (<a href="https://lexcode.tech/">lexcode.tech</a>). Para exercer seus direitos ou tirar dúvidas sobre esta política, escreva para <a href="mailto:{EMAIL}">{EMAIL}</a>. Este é o canal de atendimento aos titulares previsto na Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018, art. 41).</p>
  </section>

  <section class="secao" aria-labelledby="h2s">
    <h2 id="h2s"><span class="n">2.</span>Que dados tratamos, para quê e por quanto tempo</h2>
    <div class="tabela">
      <table>
        <thead><tr><th scope="col">Quando</th><th scope="col">Dados</th><th scope="col">Finalidade</th><th scope="col">Base legal (LGPD)</th><th scope="col">Por quanto tempo</th></tr></thead>
        <tbody>
          <tr><td>Ao acessar qualquer das páginas</td><td>Endereço IP, data e hora, endereço da página e tipo de navegador e sistema</td><td>Manter o serviço funcionando e seguro, investigar falhas e abusos</td><td>Legítimo interesse (art. 7º, IX)</td><td>Até seis meses</td></tr>
          <tr><td>Ao pedir o parecer completo</td><td>Código do contrato, nome do arquivo, termos de uso que você colar, o papel que você indicar (consumidor, fornecedor ou pesquisa) e os indícios da análise automática</td><td>Gerar o parecer que você pediu</td><td>Procedimento realizado a seu pedido (art. 7º, V)</td><td>Não gravamos: o conteúdo fica na memória do servidor só durante o pedido</td></tr>
          <tr><td>Controle de uso do parecer</td><td>Endereço IP e horário de cada pedido</td><td>Limitar os pedidos por hora e evitar abuso do serviço</td><td>Legítimo interesse (art. 7º, IX)</td><td>Até uma hora, só na memória do servidor</td></tr>
          <tr><td>Análise automática, diagramas e relatório (.md)</td><td>Código e termos que você carrega</td><td>Mostrar a análise e gerar o relatório</td><td>Não há tratamento por nós: tudo acontece no seu navegador</td><td>Não recebemos esses dados</td></tr>
        </tbody>
      </table>
    </div>
    <p>O Prédio do Smart Contract não recebe nenhum dado além dos registros de acesso: a simulação inteira, inclusive o cálculo dos hashes, acontece no seu navegador.</p>
  </section>

  <section class="secao" aria-labelledby="h3s">
    <h2 id="h3s"><span class="n">3.</span>O parecer por inteligência artificial</h2>
    <p>O parecer completo é gerado pelo <strong>DeepSeek</strong>, serviço de inteligência artificial da Hangzhou DeepSeek Artificial Intelligence Co., Ltd., com sede na China. Segundo a política de privacidade do DeepSeek, os dados são tratados e armazenados na República Popular da China e podem ser usados para treinar e melhorar os modelos dele. Os documentos do DeepSeek não informam por quanto tempo o conteúdo enviado pela API é guardado.</p>
    <ul>
      <li>O DeepSeek recebe o conteúdo do pedido, mas não o seu endereço IP: quem se conecta a ele é o nosso servidor.</li>
      <li>Esse envio é uma transferência internacional de dados, feita porque é necessária para atender ao pedido que você fez (LGPD, art. 33, IX, combinado com o art. 7º, V).</li>
      <li>Nós tratamos esse conteúdo apenas para gerar o parecer pedido e não o usamos para nenhuma outra finalidade.</li>
    </ul>
    <p class="destaque"><strong>Antes de pedir o parecer, retire do contrato e dos termos os dados pessoais e as informações sigilosas</strong>, como nomes, CPFs, e-mails, endereços de carteira que identifiquem alguém e cláusulas confidenciais. Se o material é de um cliente, obtenha a autorização dele antes de enviar. Você decide o que envia e responde pela base legal para compartilhar dados de terceiros.</p>
    <p>O parecer é gerado automaticamente e pode conter erros. Ele serve de apoio e não substitui a análise de um profissional.</p>
  </section>

  <section class="secao" aria-labelledby="h4s">
    <h2 id="h4s"><span class="n">4.</span>Com quem os dados são compartilhados</h2>
    <ul>
      <li><strong>DeepSeek</strong>: recebe o conteúdo dos pedidos de parecer, como descrito no item 3.</li>
      <li><strong>Hostinger</strong>: empresa que fornece o servidor em que as páginas funcionam e onde ficam os registros de acesso.</li>
      <li><strong>Google Fonts</strong> (Google LLC, Estados Unidos): fornece as fontes das páginas. Ao carregá-las, seu navegador envia ao Google o endereço IP e o tipo de navegador.</li>
      <li><strong>jsDelivr</strong>: rede que distribui bibliotecas de código aberto usadas nas páginas, o Three.js (prédio 3D) e o Mermaid (diagramas). Ao carregá-las, seu navegador envia o endereço IP e o tipo de navegador.</li>
      <li><strong>Autoridades públicas</strong>: quando houver obrigação legal ou ordem judicial.</li>
    </ul>
    <p>Google Fonts e jsDelivr podem operar fora do Brasil. O envio parte do seu navegador ao abrir a página, para exibir o conteúdo que você pediu. Não vendemos, não alugamos e não usamos seus dados para publicidade ou para formar perfis.</p>
  </section>

  <section class="secao" aria-labelledby="h5s">
    <h2 id="h5s"><span class="n">5.</span>Cookies e armazenamento no navegador</h2>
    <p>As páginas não criam cookies e não gravam nada no armazenamento do seu navegador. O que você carrega no Revisor desaparece quando a página é fechada ou recarregada.</p>
  </section>

  <section class="secao" aria-labelledby="h6s">
    <h2 id="h6s"><span class="n">6.</span>Segurança</h2>
    <ul>
      <li>Todo o tráfego usa conexão criptografada (HTTPS).</li>
      <li>A chave de acesso ao DeepSeek fica só no servidor e nunca é enviada ao navegador.</li>
      <li>O conteúdo dos pareceres não é gravado em disco nem em banco de dados.</li>
      <li>O acesso aos registros técnicos é restrito ao controlador.</li>
      <li>Há limite de pedidos por endereço IP e por dia.</li>
    </ul>
    <p>Se ocorrer um incidente de segurança que possa trazer risco ou dano relevante, comunicaremos os titulares afetados e a Autoridade Nacional de Proteção de Dados (ANPD), como determina o art. 48 da LGPD.</p>
  </section>

  <section class="secao" aria-labelledby="h7s">
    <h2 id="h7s"><span class="n">7.</span>Seus direitos</h2>
    <p>Pelo art. 18 da LGPD, você pode pedir:</p>
    <ul>
      <li>a confirmação de que tratamos dados seus e o acesso a eles;</li>
      <li>a correção de dados incompletos, inexatos ou desatualizados;</li>
      <li>a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a lei;</li>
      <li>a portabilidade dos dados;</li>
      <li>informações sobre com quem compartilhamos seus dados;</li>
      <li>a oposição a tratamento feito com base no legítimo interesse, se houver descumprimento da lei.</li>
    </ul>
    <p>Para exercer qualquer desses direitos, escreva para <a href="mailto:{EMAIL}">{EMAIL}</a>. Responderemos em até 15 dias (art. 19, II). Como não guardamos o conteúdo dos pareceres, os únicos dados seus que mantemos são os registros de acesso. Para localizá-los, informe a data, o horário aproximado e, se souber, o endereço IP que você usou.</p>
    <p>Você também pode apresentar petição à ANPD ou a um órgão de defesa do consumidor (art. 18, §§ 1º e 8º).</p>
  </section>

  <section class="secao" aria-labelledby="h8s">
    <h2 id="h8s"><span class="n">8.</span>Crianças e adolescentes</h2>
    <p>As ferramentas se destinam a profissionais e estudantes de Direito e não são dirigidas a menores de 18 anos.</p>
  </section>

  <section class="secao" aria-labelledby="h9s">
    <h2 id="h9s"><span class="n">9.</span>Alterações desta política</h2>
    <p>Esta política pode mudar quando o serviço mudar. A data da versão em vigor aparece no topo da página. Mudanças relevantes, como um novo fornecedor que receba seus dados, serão avisadas nas páginas do laboratório.</p>
  </section>
</main>
{comum.RODAPE}
</div>"""

DOC = f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#eef1ef" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#12161a" media="(prefers-color-scheme: dark)">
<meta name="description" content="Como o Laboratório de Smart Contracts (smart.lexcode.tech e revisor.lexcode.tech) trata dados pessoais.">
<title>Política de privacidade · Laboratório de Smart Contracts</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>:root {{ padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }} body {{ margin: 0; }} [hidden] {{ display: none !important; }}
{CSS}
</style>
</head>
<body>
{CORPO}
</body>
</html>
"""

with open(os.path.join(os.path.dirname(FONTE), "privacidade.html"), "w", encoding="utf-8", newline="\n") as fh:
    fh.write(DOC)
print("privacidade.html", len(DOC), "caracteres")
