# Revisor de Smart Contracts

Envie um contrato em Solidity e receba os pontos que podem violar o CDC ou expor o consumidor, com linha, fundamento, remédio e diagramas. O parecer completo é feito pelo DeepSeek, chamado pelo servidor.

- `index.html`: página gerada; não edite à mão. Edite `fonte/` e rode `python -I fonte/montar.py`.
- `fonte/nucleo.js`: análise automática (porta do extrator da skill `analise-smart-contracts`) e diagramas Mermaid.
- `server.py`: serve a página, `/health`, `/api/config` e `/api/parecer` (streaming NDJSON). Sem dependências.

## Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `DEEPSEEK_API_KEY` | — | chave da API; sem ela o parecer fica desativado |
| `DEEPSEEK_MODEL` | `deepseek-flash` | modelo |
| `MAX_TOKENS` | `32000` | limite de saída |
| `LIMITE_IP_HORA` | `8` | pareceres por IP por hora |
| `LIMITE_DIA` | `150` | pareceres por dia, somando todos |
| `ACCESS_CODE` | — | se definido, o parecer exige este código |

A chave fica só no Environment do Dokploy, nunca no repositório.
