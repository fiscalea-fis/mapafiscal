# Mapa Fiscal — pacote do site

Site 100% estático (HTML, CSS e JavaScript). Sem servidor, sem banco de dados, sem build.

## Estrutura

| Arquivo | O que é |
|---|---|
| `index.html` | Página de apresentação e vendas (gratuito × Pro) |
| `ferramenta/index.html` | O Mapa Fiscal v1 (a ferramenta gratuita) |
| `termos.html`, `privacidade.html` | Modelos de documentos legais. **Revisar com advogado** |
| `404.html` | Página de erro |
| `assets/auth.js`, `assets/config.js` | Botão e janela de login (Supabase) |
| `supabase/setup.sql` | Tabela de perfis e regras de segurança do banco |
| `_headers` | Cabeçalhos de segurança (Cloudflare Pages e Netlify) |
| `assets/site.css` | Estilo compartilhado da página de vendas |

## Antes de publicar (checklist)

1. **Termos e privacidade:** preencher os campos amarelos `[ASSIM]` (e-mail de contato do projeto, cidade/UF, plataforma, região do Supabase). Não há campo de CPF/CNPJ. Revisar com um advogado.
2. **Cookies/métricas:** se ativar qualquer ferramenta de análise, atualizar a seção 5 da privacidade.
3. **Pro:** o botão "Pro: em breve" muda sozinho quando você colar o link do Hotmart em `CONFIG.HOTMART_URL`, no final do `index.html`.
4. **Conferir na ferramenta** (ver relatório de entrega): nomes das finalidades 5 e 6 da NF-e, números dos atos conjuntos da Reforma e o link do MDF-e.
5. Ativar o login (seção abaixo).

## Publicar grátis no Cloudflare Pages

1. Crie conta em cloudflare.com e abra **Workers & Pages > Create > Pages > Upload assets**.
2. Dê um nome ao projeto e envie a **pasta `site`** inteira (ou o zip descompactado).
3. Clique em Deploy. Você recebe um endereço `nome.pages.dev` com HTTPS.
4. Domínio próprio: compre um `.com.br` (registro.br) e adicione em **Custom domains**.

Alternativa: Netlify (arraste a pasta em app.netlify.com/drop). **Evite o GitHub Pages para site comercial**, pois os termos dele restringem esse uso.

## Para atualizar o conteúdo

Edite os arquivos e envie a pasta de novo. Atualize também a **data de referência** nos textos (hoje: novembro de 2026).

## Limitações conhecidas

- Os textos legais são modelos, não pareceres.
- O plano Pro ainda não existe. A página de vendas descreve o que está planejado como "em construção".
- A ferramenta usa fontes do Google Fonts: sem internet, cai para a fonte do sistema.
- O login (Supabase) só autentica e mostra o plano. Ele ainda não protege conteúdo, porque o Pro não existe; veja a seção abaixo.

## Login com Supabase

**Já feito (29/12/2026):** projeto `fiscalea-fis` (us-east-1) criado, `setup.sql` aplicado e `assets/config.js` preenchido. Falta só o que está nos passos 4 a 8.

As contas ficam no **Supabase Auth**. A senha é guardada criptografada pelo Supabase e nunca passa por tabela sua.

1. Crie um projeto grátis em supabase.com (escolha uma região; confirme-a na política de privacidade).
2. **SQL Editor:** cole e execute `supabase/setup.sql`. Ele cria a tabela `profiles` com RLS: cada usuário só lê o próprio perfil e **ninguém se promove a Pro pelo navegador**. O plano é alterado só por você, no Table Editor.
3. **Project Settings > API:** copie a *Project URL* e a chave *anon / publishable* para `assets/config.js`. Ela é pública por desenho. **Nunca use a `service_role`/secret no site.**
4. **Authentication > URL Configuration:** em *Site URL* coloque o endereço do seu site e, em *Redirect URLs*, `https://seu-site/**` (inclui `/ferramenta/`). Sem isso, os links dos e-mails não voltam ao site.
5. **Authentication > Providers > Email:** mantenha *Confirm email* ligado e defina a senha mínima em 8 caracteres.
6. **E-mails:** o remetente padrão do Supabase tem limite baixo de envios por hora e serve para teste. Antes de vender, configure um SMTP próprio (Authentication > SMTP).
7. Para reduzir cadastros falsos, ative o CAPTCHA (Authentication > Attack Protection, compatível com Cloudflare Turnstile).
8. Publique de novo e teste: criar conta, confirmar e-mail, entrar, sair e recuperar senha.

Observações: o login é opcional e ainda não bloqueia nada, porque o conteúdo Pro não existe. Quando existir, o conteúdo realmente pago deve ficar na área de membros da plataforma de vendas ou atrás de verificação no servidor. Esconder conteúdo apenas no navegador não protege. A biblioteca do Supabase é carregada do CDN jsDelivr (versão fixa 2.45.4); confirme no primeiro teste que ela carrega.
