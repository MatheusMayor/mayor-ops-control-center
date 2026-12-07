-- Dados DEMO para desenvolvimento e staging. NUNCA rodar em produção (RF17).
-- Todas as páginas aqui têm is_demo = true e ficam fora dos KPIs reais.
insert into public.clients (id, name) values
  ('00000000-0000-4000-8000-00000000000a', 'Cliente DEMO A'),
  ('00000000-0000-4000-8000-00000000000b', 'Cliente DEMO B'),
  ('00000000-0000-4000-8000-00000000000c', 'Cliente DEMO C');

insert into public.pages (client_id, name, url, is_demo, http_status, crm_status, last_status_code, last_latency_ms, last_checked_at, last_confirmed_submission_at) values
  ('00000000-0000-4000-8000-00000000000a', 'Landing Cliente DEMO A', 'https://demo-a.example.com', true, 'ONLINE', 'ATIVA', 200, 412, now() - interval '2 minutes', now() - interval '45 minutes'),
  ('00000000-0000-4000-8000-00000000000a', 'Institucional Cliente DEMO A', 'https://www.demo-a.example.com', true, 'ONLINE', 'NAO_CONFIGURADO', 200, 290, now() - interval '2 minutes', null),
  ('00000000-0000-4000-8000-00000000000b', 'Promo Cliente DEMO B', 'https://demo-b.example.com/promo', true, 'OFFLINE', 'FALHA', 503, null, now() - interval '1 minute', now() - interval '18 hours'),
  ('00000000-0000-4000-8000-00000000000c', 'Orçamento Cliente DEMO C', 'https://demo-c.example.com', true, 'DEGRADADO', 'ATIVA', 200, 4100, now() - interval '2 minutes', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-00000000000c', 'Captação Cliente DEMO C', 'https://demo-c.example.com/lp', true, 'ONLINE', 'SEM_ENVIOS', 200, 380, now() - interval '3 minutes', now() - interval '2 days');

insert into public.incidents (page_id, kind, opened_at, summary)
select id, 'HTTP', now() - interval '3 hours', 'DEMO: página fora do ar (HTTP 503)' from public.pages where url = 'https://demo-b.example.com/promo';
insert into public.incidents (page_id, kind, opened_at, summary)
select id, 'CRM', now() - interval '170 minutes', 'DEMO: falha na consulta ao Clint' from public.pages where url = 'https://demo-b.example.com/promo';
insert into public.incidents (page_id, kind, opened_at, resolved_at, summary)
select id, 'HTTP', now() - interval '2 hours', now() - interval '80 minutes', 'DEMO: página lenta (4,1 s)' from public.pages where url = 'https://demo-c.example.com';
