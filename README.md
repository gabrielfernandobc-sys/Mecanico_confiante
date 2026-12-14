# Mecânico confiante

App web de consulta e aprendizado de mecânica automotiva, focado na frota brasileira.

- **Diagnóstico por sintoma**: causas mecânicas e elétricas ordenadas, que se reordenam conforme quando o problema acontece, com testes passo a passo.
- **Códigos OBD-II**: decodifica qualquer código pelo padrão e comenta os mais comuns.
- **Desmontar e montar**: roteiros de serviços comuns, ferramentas e cuidados.
- **Módulos por sistema** com perguntas para fixar, progresso e dias seguidos de estudo (salvos no navegador).
- **Manuais**: onde obter manuais do proprietário e informação técnica oficial (o app não hospeda cópias de manuais).
- **Glossário** e **tira-dúvidas** com busca em linguagem natural.

## Estrutura

- `index.html`, `style.css`, `app.js`: o app, sem dependências nem build.
- `data/base.json`: sintomas, causas, testes, condições e códigos OBD-II.
- `data/conteudo.json`: módulos, procedimentos, glossário e fontes de manuais.

Para adicionar conteúdo, edite só os arquivos em `data/`.

## Rodar localmente

```
python3 -m http.server 8000
```

Abra http://localhost:8000.

## Publicar

Settings › Pages › Deploy from a branch › `main` / `(root)`.

Conteúdo de referência geral: confirme sempre especificações, torques e procedimentos no manual do fabricante do modelo e ano exatos.
