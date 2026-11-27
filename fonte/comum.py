"""Componentes comuns do Laboratório de Smart Contracts (smart.lexcode.tech e revisor.lexcode.tech)."""

URL_PREDIO = "https://smart.lexcode.tech/"
URL_REVISOR = "https://revisor.lexcode.tech/"
URL_FUNDADOR = "https://lexcode.tech/#fundador"


def barra(atual):
    def item(n, url, rotulo):
        cur = ' aria-current="page"' if n == atual else ""
        return f'<a href="{url}"{cur}><span class="art">Art. {n}º</span> {rotulo}</a>'
    return f"""<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="lab-barra">
  <a class="lab-marca" href="{URL_PREDIO}"><b translate="no">LEXCODE</b><span>Laboratório de Smart Contracts</span></a>
  <nav class="lab-nav" aria-label="Ferramentas do laboratório">
    {item(1, URL_PREDIO, "Como funciona")}
    {item(2, URL_REVISOR, "Analisar um contrato")}
  </nav>
</header>"""


RODAPE = f"""<footer class="lab-rodape">
  <p>Laboratório de Smart Contracts: <a href="{URL_PREDIO}">Art. 1º Como funciona</a> · <a href="{URL_REVISOR}">Art. 2º Analisar um contrato</a> · <a href="https://revisor.lexcode.tech/privacidade">Política de privacidade</a></p>
  <p class="lab-assinatura">Desenvolvida por <a href="{URL_FUNDADOR}" translate="no">lexcode.tech</a></p>
</footer>"""

TERMOS = [
    ("Smart contract", "Programa publicado na blockchain que executa as regras escritas no código. Se o código permite uma ação, ela executa; se não permite, nenhuma ordem externa a faz executar."),
    ("Carteira e chave privada", "A carteira guarda a chave privada, que funciona como assinatura: quem tem a chave autoriza transações em nome da conta."),
    ("Transação", "Pedido assinado para chamar uma função do contrato, como comprar() ou arrepender()."),
    ("Mempool", "Fila da rede onde as transações assinadas esperam até um validador incluí-las num bloco."),
    ("Nó validador", "Computador da rede que executa o código e confirma o resultado. Todos executam o mesmo código e chegam ao mesmo resultado."),
    ("Transação revertida", "Quando uma regra do código não é cumprida, a transação é desfeita e nada muda. Ela fica registrada e a taxa da rede é cobrada mesmo assim."),
    ("Bloco e hash", "O bloco reúne transações; o hash é uma impressão digital do conteúdo. Cada bloco guarda o hash do anterior, então alterar um bloco quebra a cadeia."),
    ("Taxa da rede (gas)", "Valor pago à rede para executar uma transação. Quem chama a função paga, inclusive quando pede um reembolso."),
    ("Dono do contrato (owner)", "Conta com poderes especiais definidos no código, como mudar o preço, pausar ou sacar. Na relação de consumo, costuma ser o fornecedor."),
    ("Pausa", "Função que trava partes do contrato. Pode ser legítima para novas vendas; vira problema quando trava a saída do consumidor."),
    ("Contrato atualizável", "Contrato cujo código o dono pode trocar depois. As regras que valem hoje podem não valer amanhã."),
    ("Multisig", "Conta controlada por várias chaves, que exige mais de uma assinatura para agir. Reduz o risco de um único dono."),
    ("Reentrância", "Falha em que um contrato atacante chama de novo a função de pagamento antes de o saldo ser zerado, levando valores de outras pessoas."),
    ("Token", "Unidade digital emitida por um contrato, como uma moeda estável ou pontos. Aqui, os valores em reais representam um token de teste."),
]

GLOSSARIO_DL = "<dl>\n" + "\n".join(f"      <div><dt>{t}</dt><dd>{d}</dd></div>" for t, d in TERMOS) + "\n    </dl>"

CSS = """
/* Laboratório de Smart Contracts: barra, rodapé e glossário (iguais nas duas páginas) */
.skip { position: absolute; left: max(16px, env(safe-area-inset-left, 0px)); top: -64px; z-index: 50; background: var(--ink); color: var(--bg); padding: 10px 14px; border-radius: var(--radius); font: 600 .9rem var(--font-body); text-decoration: none; }
.skip:focus { top: calc(8px + env(safe-area-inset-top, 0px)); }
.lab-barra { display: flex; flex-direction: row; justify-content: space-between; align-items: center; gap: 12px 24px; flex-wrap: wrap; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.lab-marca { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; min-width: 0; color: var(--ink); text-decoration: none; }
.lab-marca b { font: 600 .8rem/1 var(--font-mono); letter-spacing: .2em; }
.lab-marca span { font: italic 500 1.15rem/1.2 var(--font-display); color: var(--muted); transition: color .15s ease; }
.lab-marca:hover span { color: var(--ink); }
.lab-nav { display: flex; gap: 6px; flex-wrap: wrap; }
.lab-nav a { display: inline-flex; align-items: baseline; gap: 8px; padding: 9px 13px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--ink); text-decoration: none; font: 500 .93rem/1.2 var(--font-body); transition: border-color .15s ease, background-color .15s ease, color .15s ease; }
.lab-nav a .art { font: 500 .72rem/1 var(--font-mono); letter-spacing: .04em; color: var(--seal); }
.lab-nav a:hover { border-color: var(--accent); }
.lab-nav a:active { transform: translateY(1px); }
.lab-nav a[aria-current="page"] { background: var(--ink); border-color: var(--ink); color: var(--bg); }
.lab-nav a[aria-current="page"] .art { color: var(--seal-on-ink); }
.lab-nav a:focus-visible, .lab-marca:focus-visible, .lab-rodape a:focus-visible, .skip:focus-visible, .glossario a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.lab-rodape { display: flex; justify-content: space-between; align-items: baseline; gap: 8px 24px; flex-wrap: wrap; padding-top: 16px; border-top: 1px solid var(--line); font-size: .88rem; color: var(--muted); }
.lab-rodape p { margin: 0; }
.lab-rodape a { color: var(--ink); text-underline-offset: 3px; }
.lab-rodape .lab-assinatura a { font-family: var(--font-mono); color: var(--accent); }
.glossario dl { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 32px; }
@media (max-width: 720px) { .glossario dl { grid-template-columns: minmax(0, 1fr); } }
.glossario dl > div { min-width: 0; }
.glossario dt { font-weight: 600; }
.glossario dd { margin: 2px 0 0; color: var(--muted); font-size: .92rem; max-width: 62ch; }
.como-usar { list-style: none; counter-reset: passo; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 24px; font-size: .94rem; }
.como-usar li { counter-increment: passo; position: relative; padding-left: 2.2em; max-width: 38ch; }
.como-usar li::before { content: counter(passo); position: absolute; left: 0; top: .15em; font: 600 .76rem/1 var(--font-mono); color: var(--seal); border: 1px solid var(--seal); border-radius: var(--radius); padding: 3px 6px; }
[id] { scroll-margin-top: 16px; }
"""
