--
-- PostgreSQL database dump
--

\restrict WTKuFndSdLaCmF5eSRqV6QPTPnNCeOI6WhIzRXloPLcWWnKXgwELEhpT2ZGJx2y

-- Dumped from database version 18.6 (Debian 18.6-1.pgdg13+2)
-- Dumped by pg_dump version 18.6 (Debian 18.6-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: atividade; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.atividade (
    id bigint NOT NULL,
    usuario_id bigint,
    usuario_nome character varying(150),
    acao character varying(15) NOT NULL,
    entidade character varying(30) NOT NULL,
    entidade_id bigint,
    descricao character varying(255) NOT NULL,
    data timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_atividade_acao CHECK (((acao)::text = ANY ((ARRAY['CRIAR'::character varying, 'EDITAR'::character varying, 'EXCLUIR'::character varying, 'PAGAR'::character varying, 'MOVIMENTAR'::character varying])::text[])))
);


--
-- Name: atividade_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.atividade_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: atividade_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.atividade_id_seq OWNED BY public.atividade.id;


--
-- Name: flyway_schema_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.flyway_schema_history (
    installed_rank integer NOT NULL,
    version character varying(50),
    description character varying(200) NOT NULL,
    type character varying(20) NOT NULL,
    script character varying(1000) NOT NULL,
    checksum integer,
    installed_by character varying(100) NOT NULL,
    installed_on timestamp without time zone DEFAULT now() NOT NULL,
    execution_time integer NOT NULL,
    success boolean NOT NULL
);


--
-- Name: lancamento_financeiro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lancamento_financeiro (
    id bigint NOT NULL,
    descricao character varying(200) NOT NULL,
    tipo character varying(10) NOT NULL,
    categoria character varying(100),
    valor numeric(12,2) NOT NULL,
    forma_pagamento character varying(20),
    status character varying(15) DEFAULT 'PENDENTE'::character varying NOT NULL,
    data_vencimento date,
    data_pagamento date,
    observacoes text,
    data_criacao timestamp without time zone DEFAULT now() NOT NULL,
    data_atualizacao timestamp without time zone,
    grupo_id character varying(36),
    parcela_numero integer,
    parcela_total integer,
    recorrencia character varying(10),
    CONSTRAINT ck_lancamento_forma_pagamento CHECK (((forma_pagamento IS NULL) OR ((forma_pagamento)::text = ANY ((ARRAY['DINHEIRO'::character varying, 'CARTAO_CREDITO'::character varying, 'CARTAO_DEBITO'::character varying, 'PIX'::character varying, 'BOLETO'::character varying, 'TRANSFERENCIA'::character varying])::text[])))),
    CONSTRAINT ck_lancamento_parcela CHECK (((parcela_numero IS NULL) OR ((parcela_numero >= 1) AND (parcela_numero <= parcela_total)))),
    CONSTRAINT ck_lancamento_recorrencia CHECK (((recorrencia IS NULL) OR ((recorrencia)::text = ANY ((ARRAY['PARCELADO'::character varying, 'MENSAL'::character varying])::text[])))),
    CONSTRAINT ck_lancamento_status CHECK (((status)::text = ANY ((ARRAY['PENDENTE'::character varying, 'PAGO'::character varying, 'CANCELADO'::character varying, 'VENCIDO'::character varying])::text[]))),
    CONSTRAINT ck_lancamento_tipo CHECK (((tipo)::text = ANY ((ARRAY['RECEITA'::character varying, 'DESPESA'::character varying])::text[]))),
    CONSTRAINT ck_lancamento_valor CHECK ((valor >= (0)::numeric))
);


--
-- Name: lancamento_financeiro_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lancamento_financeiro_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lancamento_financeiro_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lancamento_financeiro_id_seq OWNED BY public.lancamento_financeiro.id;


--
-- Name: movimentacao_estoque; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.movimentacao_estoque (
    id bigint NOT NULL,
    produto_id bigint NOT NULL,
    tipo character varying(10) NOT NULL,
    quantidade numeric(12,3) NOT NULL,
    saldo_anterior numeric(12,3) NOT NULL,
    saldo_posterior numeric(12,3) NOT NULL,
    motivo character varying(15) NOT NULL,
    observacao character varying(255),
    usuario_id bigint,
    usuario_nome character varying(150),
    data timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_movimentacao_motivo CHECK (((motivo)::text = ANY ((ARRAY['COMPRA'::character varying, 'VENDA'::character varying, 'PERDA'::character varying, 'DEVOLUCAO'::character varying, 'INVENTARIO'::character varying])::text[]))),
    CONSTRAINT ck_movimentacao_quantidade CHECK ((quantidade >= (0)::numeric)),
    CONSTRAINT ck_movimentacao_saldo CHECK ((saldo_posterior >= (0)::numeric)),
    CONSTRAINT ck_movimentacao_tipo CHECK (((tipo)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SAIDA'::character varying, 'AJUSTE'::character varying])::text[])))
);


--
-- Name: movimentacao_estoque_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.movimentacao_estoque_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: movimentacao_estoque_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.movimentacao_estoque_id_seq OWNED BY public.movimentacao_estoque.id;


--
-- Name: produto; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.produto (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    codigo character varying(50) NOT NULL,
    codigo_barras character varying(50),
    categoria character varying(100),
    descricao text,
    unidade_medida character varying(10) DEFAULT 'UN'::character varying NOT NULL,
    preco_custo numeric(12,2) DEFAULT 0 NOT NULL,
    preco_venda numeric(12,2) DEFAULT 0 NOT NULL,
    quantidade_estoque numeric(12,3) DEFAULT 0 NOT NULL,
    estoque_minimo numeric(12,3) DEFAULT 0 NOT NULL,
    fornecedor character varying(150),
    localizacao character varying(100),
    ativo boolean DEFAULT true NOT NULL,
    data_criacao timestamp without time zone DEFAULT now() NOT NULL,
    data_atualizacao timestamp without time zone,
    foto_arquivo character varying(255),
    foto_atualizada_em timestamp without time zone,
    CONSTRAINT ck_produto_estoque_minimo CHECK ((estoque_minimo >= (0)::numeric)),
    CONSTRAINT ck_produto_preco_custo CHECK ((preco_custo >= (0)::numeric)),
    CONSTRAINT ck_produto_preco_venda CHECK ((preco_venda >= (0)::numeric)),
    CONSTRAINT ck_produto_quantidade_estoque CHECK ((quantidade_estoque >= (0)::numeric)),
    CONSTRAINT ck_produto_unidade_medida CHECK (((unidade_medida)::text = ANY ((ARRAY['UN'::character varying, 'KG'::character varying, 'G'::character varying, 'L'::character varying, 'ML'::character varying, 'CX'::character varying, 'PCT'::character varying, 'DZ'::character varying])::text[])))
);


--
-- Name: produto_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.produto_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: produto_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.produto_id_seq OWNED BY public.produto.id;


--
-- Name: usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuario (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    login character varying(50) NOT NULL,
    password character varying(255) NOT NULL,
    email character varying(150),
    ativo boolean DEFAULT true NOT NULL,
    data_criacao timestamp without time zone DEFAULT now() NOT NULL,
    data_atualizacao timestamp without time zone,
    papel character varying(10) DEFAULT 'OPERADOR'::character varying NOT NULL,
    CONSTRAINT ck_usuario_papel CHECK (((papel)::text = ANY ((ARRAY['ADMIN'::character varying, 'OPERADOR'::character varying])::text[])))
);


--
-- Name: usuario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuario_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuario_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuario_id_seq OWNED BY public.usuario.id;


--
-- Name: atividade id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atividade ALTER COLUMN id SET DEFAULT nextval('public.atividade_id_seq'::regclass);


--
-- Name: lancamento_financeiro id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lancamento_financeiro ALTER COLUMN id SET DEFAULT nextval('public.lancamento_financeiro_id_seq'::regclass);


--
-- Name: movimentacao_estoque id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao_estoque ALTER COLUMN id SET DEFAULT nextval('public.movimentacao_estoque_id_seq'::regclass);


--
-- Name: produto id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.produto ALTER COLUMN id SET DEFAULT nextval('public.produto_id_seq'::regclass);


--
-- Name: usuario id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario ALTER COLUMN id SET DEFAULT nextval('public.usuario_id_seq'::regclass);


--
-- Data for Name: atividade; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.atividade (id, usuario_id, usuario_nome, acao, entidade, entidade_id, descricao, data) FROM stdin;
1	1	Alex Morgan	CRIAR	PRODUTO	18	Produto cadastrado · Ovos brancos dúzia	2026-12-13 17:34:13.331483
2	1	Alex Morgan	MOVIMENTAR	PRODUTO	9	Saída de 1 un · Iogurte natural 170 g	2026-12-14 17:34:13.331483
3	1	Alex Morgan	EDITAR	PRODUTO	7	Produto editado · Leite integral 1 L	2026-12-15 12:34:13.331483
4	1	Alex Morgan	MOVIMENTAR	PRODUTO	7	Saída de 12 un · Leite integral 1 L	2026-12-15 14:34:13.331483
5	1	Alex Morgan	PAGAR	LANCAMENTO	75	Venda balcão marcada como paga	2026-12-15 16:34:13.331483
6	1	Alex Morgan	MOVIMENTAR	PRODUTO	1	Entrada de 48 un · Café torrado 500 g	2026-12-15 17:22:13.331483
\.


--
-- Data for Name: flyway_schema_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, installed_on, execution_time, success) FROM stdin;
1	1	create table usuario	SQL	V1__create_table_usuario.sql	269740732	prumo	2026-12-15 17:33:55.640819	12	t
2	2	create table produto	SQL	V2__create_table_produto.sql	1375177616	prumo	2026-12-15 17:33:55.687777	13	t
3	3	create table lancamento financeiro	SQL	V3__create_table_lancamento_financeiro.sql	1245881335	prumo	2026-12-15 17:33:55.721432	13	t
4	4	create table movimentacao estoque	SQL	V4__create_table_movimentacao_estoque.sql	598033473	prumo	2026-12-15 17:33:55.750587	11	t
5	5	add foto produto	SQL	V5__add_foto_produto.sql	-686250295	prumo	2026-12-15 17:33:55.779063	5	t
6	6	add parcelamento lancamento	SQL	V6__add_parcelamento_lancamento.sql	545035110	prumo	2026-12-15 17:33:55.797612	12	t
7	7	create table atividade	SQL	V7__create_table_atividade.sql	1550158535	prumo	2026-12-15 17:33:55.822797	7	t
8	8	add papel usuario	SQL	V8__add_papel_usuario.sql	378451635	prumo	2026-12-15 17:33:55.841149	6	t
\.


--
-- Data for Name: lancamento_financeiro; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lancamento_financeiro (id, descricao, tipo, categoria, valor, forma_pagamento, status, data_vencimento, data_pagamento, observacoes, data_criacao, data_atualizacao, grupo_id, parcela_numero, parcela_total, recorrencia) FROM stdin;
1	Venda balcão · semana 1	RECEITA	Vendas	7253.57	PIX	PAGO	2026-07-03	2026-07-03	\N	2026-12-15 17:34:13.214033	\N	\N	\N	\N	\N
2	Venda balcão · semana 2	RECEITA	Vendas	6801.26	CARTAO_DEBITO	PAGO	2026-07-10	2026-07-10	\N	2026-12-15 17:34:13.216903	\N	\N	\N	\N	\N
3	Venda balcão · semana 3	RECEITA	Vendas	7628.43	PIX	PAGO	2026-07-17	2026-07-17	\N	2026-12-15 17:34:13.218613	\N	\N	\N	\N	\N
4	Venda balcão · semana 4	RECEITA	Vendas	5393.50	CARTAO_DEBITO	PAGO	2026-07-24	2026-07-24	\N	2026-12-15 17:34:13.220326	\N	\N	\N	\N	\N
5	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	PAGO	2026-07-10	2026-07-10	\N	2026-12-15 17:34:13.221967	\N	\N	\N	\N	\N
6	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-07-05	2026-07-05	\N	2026-12-15 17:34:13.223566	\N	\N	\N	\N	\N
7	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PAGO	2026-07-18	2026-07-18	\N	2026-12-15 17:34:13.225029	\N	\N	\N	\N	\N
8	Reposição hortifrúti	DESPESA	Mercadorias	345.40	DINHEIRO	PAGO	2026-07-15	2026-07-15	\N	2026-12-15 17:34:13.22656	\N	\N	\N	\N	\N
9	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	5254.75	BOLETO	PAGO	2026-07-22	2026-07-22	\N	2026-12-15 17:34:13.228106	\N	\N	\N	\N	\N
10	Venda balcão · semana 1	RECEITA	Vendas	6180.75	PIX	PAGO	2026-08-03	2026-08-03	\N	2026-12-15 17:34:13.229603	\N	\N	\N	\N	\N
11	Venda balcão · semana 2	RECEITA	Vendas	5386.60	CARTAO_DEBITO	PAGO	2026-08-10	2026-08-10	\N	2026-12-15 17:34:13.230924	\N	\N	\N	\N	\N
12	Venda balcão · semana 3	RECEITA	Vendas	7444.04	PIX	PAGO	2026-08-17	2026-08-17	\N	2026-12-15 17:34:13.231994	\N	\N	\N	\N	\N
13	Venda balcão · semana 4	RECEITA	Vendas	7541.30	CARTAO_DEBITO	PAGO	2026-08-24	2026-08-24	\N	2026-12-15 17:34:13.233123	\N	\N	\N	\N	\N
14	Serviço de entrega · Mercado Bom Preço	RECEITA	Serviços	1250.00	PIX	PAGO	2026-08-12	2026-08-12	\N	2026-12-15 17:34:13.23442	\N	\N	\N	\N	\N
15	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	PAGO	2026-08-10	2026-08-10	\N	2026-12-15 17:34:13.235857	\N	\N	\N	\N	\N
16	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-08-05	2026-08-05	\N	2026-12-15 17:34:13.237395	\N	\N	\N	\N	\N
17	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PAGO	2026-08-18	2026-08-18	\N	2026-12-15 17:34:13.238997	\N	\N	\N	\N	\N
18	Reposição hortifrúti	DESPESA	Mercadorias	378.40	DINHEIRO	PAGO	2026-08-15	2026-08-15	\N	2026-12-15 17:34:13.240447	\N	\N	\N	\N	\N
19	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	6787.75	BOLETO	PAGO	2026-08-22	2026-08-22	\N	2026-12-15 17:34:13.241865	\N	\N	\N	\N	\N
20	Venda balcão · semana 1	RECEITA	Vendas	5945.12	PIX	PAGO	2026-09-03	2026-09-03	\N	2026-12-15 17:34:13.243188	\N	\N	\N	\N	\N
21	Venda balcão · semana 2	RECEITA	Vendas	7686.92	CARTAO_DEBITO	PAGO	2026-09-10	2026-09-10	\N	2026-12-15 17:34:13.245028	\N	\N	\N	\N	\N
22	Venda balcão · semana 3	RECEITA	Vendas	6213.08	PIX	PAGO	2026-09-17	2026-09-17	\N	2026-12-15 17:34:13.246658	\N	\N	\N	\N	\N
23	Venda balcão · semana 4	RECEITA	Vendas	6241.07	CARTAO_DEBITO	PAGO	2026-09-24	2026-09-24	\N	2026-12-15 17:34:13.248346	\N	\N	\N	\N	\N
24	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	PAGO	2026-09-10	2026-09-10	\N	2026-12-15 17:34:13.249893	\N	\N	\N	\N	\N
25	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-09-05	2026-09-05	\N	2026-12-15 17:34:13.251562	\N	\N	\N	\N	\N
26	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PAGO	2026-09-18	2026-09-18	\N	2026-12-15 17:34:13.253188	\N	\N	\N	\N	\N
27	Reposição hortifrúti	DESPESA	Mercadorias	388.40	DINHEIRO	PAGO	2026-09-15	2026-09-15	\N	2026-12-15 17:34:13.254733	\N	\N	\N	\N	\N
28	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	8116.75	BOLETO	PAGO	2026-09-22	2026-09-22	\N	2026-12-15 17:34:13.256081	\N	\N	\N	\N	\N
29	Venda balcão · semana 1	RECEITA	Vendas	7001.57	PIX	PAGO	2026-10-03	2026-10-03	\N	2026-12-15 17:34:13.257564	\N	\N	\N	\N	\N
30	Venda balcão · semana 2	RECEITA	Vendas	6467.96	CARTAO_DEBITO	PAGO	2026-10-10	2026-10-10	\N	2026-12-15 17:34:13.259457	\N	\N	\N	\N	\N
31	Venda balcão · semana 3	RECEITA	Vendas	7558.79	PIX	PAGO	2026-10-17	2026-10-17	\N	2026-12-15 17:34:13.263141	\N	\N	\N	\N	\N
32	Venda balcão · semana 4	RECEITA	Vendas	8334.65	CARTAO_DEBITO	PAGO	2026-10-24	2026-10-24	\N	2026-12-15 17:34:13.264864	\N	\N	\N	\N	\N
33	Serviço de entrega · Mercado Bom Preço	RECEITA	Serviços	1250.00	PIX	PAGO	2026-10-12	2026-10-12	\N	2026-12-15 17:34:13.266205	\N	\N	\N	\N	\N
34	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	PAGO	2026-10-10	2026-10-10	\N	2026-12-15 17:34:13.267421	\N	\N	\N	\N	\N
35	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-10-05	2026-10-05	\N	2026-12-15 17:34:13.268606	\N	\N	\N	\N	\N
36	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PAGO	2026-10-18	2026-10-18	\N	2026-12-15 17:34:13.269778	\N	\N	\N	\N	\N
37	Reposição hortifrúti	DESPESA	Mercadorias	370.40	DINHEIRO	PAGO	2026-10-15	2026-10-15	\N	2026-12-15 17:34:13.271078	\N	\N	\N	\N	\N
38	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	5258.75	BOLETO	PAGO	2026-10-22	2026-10-22	\N	2026-12-15 17:34:13.272761	\N	\N	\N	\N	\N
39	Venda balcão · semana 1	RECEITA	Vendas	7777.81	PIX	PAGO	2026-11-03	2026-11-03	\N	2026-12-15 17:34:13.274588	\N	\N	\N	\N	\N
40	Venda balcão · semana 2	RECEITA	Vendas	7698.03	CARTAO_DEBITO	PAGO	2026-11-10	2026-11-10	\N	2026-12-15 17:34:13.276221	\N	\N	\N	\N	\N
41	Venda balcão · semana 3	RECEITA	Vendas	7263.71	PIX	PAGO	2026-11-17	2026-11-17	\N	2026-12-15 17:34:13.277829	\N	\N	\N	\N	\N
42	Venda balcão · semana 4	RECEITA	Vendas	8165.41	CARTAO_DEBITO	PAGO	2026-11-24	2026-11-24	\N	2026-12-15 17:34:13.279307	\N	\N	\N	\N	\N
43	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	PAGO	2026-11-10	2026-11-10	\N	2026-12-15 17:34:13.280831	\N	\N	\N	\N	\N
44	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-11-05	2026-11-05	\N	2026-12-15 17:34:13.282338	\N	\N	\N	\N	\N
45	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PAGO	2026-11-18	2026-11-18	\N	2026-12-15 17:34:13.284025	\N	\N	\N	\N	\N
46	Reposição hortifrúti	DESPESA	Mercadorias	362.40	DINHEIRO	PAGO	2026-11-15	2026-11-15	\N	2026-12-15 17:34:13.285402	\N	\N	\N	\N	\N
47	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	7854.75	BOLETO	PAGO	2026-11-22	2026-11-22	\N	2026-12-15 17:34:13.286705	\N	\N	\N	\N	\N
48	Venda balcão · semana 1	RECEITA	Vendas	7143.50	PIX	PAGO	2026-12-03	2026-12-03	\N	2026-12-15 17:34:13.288039	\N	\N	\N	\N	\N
49	Venda balcão · semana 2	RECEITA	Vendas	6167.46	CARTAO_DEBITO	PAGO	2026-12-10	2026-12-10	\N	2026-12-15 17:34:13.289566	\N	\N	\N	\N	\N
50	Venda balcão · semana 3	RECEITA	Vendas	6394.34	PIX	PENDENTE	2026-12-17	\N	\N	2026-12-15 17:34:13.291016	\N	\N	\N	\N	\N
51	Venda balcão · semana 4	RECEITA	Vendas	8429.59	CARTAO_DEBITO	PENDENTE	2026-12-24	\N	\N	2026-12-15 17:34:13.292523	\N	\N	\N	\N	\N
52	Serviço de entrega · Mercado Bom Preço	RECEITA	Serviços	1250.00	PIX	PAGO	2026-12-12	2026-12-12	\N	2026-12-15 17:34:13.293964	\N	\N	\N	\N	\N
53	Aluguel da loja	DESPESA	Fixas	1800.00	TRANSFERENCIA	VENCIDO	2026-12-10	\N	\N	2026-12-15 17:34:13.295639	\N	\N	\N	\N	\N
54	Salários	DESPESA	Pessoal	6400.00	TRANSFERENCIA	PAGO	2026-12-05	2026-12-05	\N	2026-12-15 17:34:13.297179	\N	\N	\N	\N	\N
55	Internet e telefone	DESPESA	Fixas	189.90	BOLETO	PENDENTE	2026-12-18	\N	\N	2026-12-15 17:34:13.298751	\N	\N	\N	\N	\N
56	Reposição hortifrúti	DESPESA	Mercadorias	325.40	DINHEIRO	PENDENTE	2026-12-15	\N	\N	2026-12-15 17:34:13.300577	\N	\N	\N	\N	\N
57	Compra de mercadorias · Atacado Bom Preço	DESPESA	Mercadorias	7264.75	BOLETO	PENDENTE	2026-12-22	\N	\N	2026-12-15 17:34:13.302151	\N	\N	\N	\N	\N
58	Assinatura de software (cancelada)	DESPESA	Fixas	99.90	CARTAO_CREDITO	CANCELADO	2026-12-18	\N	\N	2026-12-15 17:34:13.303531	\N	\N	\N	\N	\N
59	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2026-12-20	\N	\N	2026-12-15 17:34:13.304974	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	1	12	MENSAL
60	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-01-20	\N	\N	2026-12-15 17:34:13.306549	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	2	12	MENSAL
61	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-02-20	\N	\N	2026-12-15 17:34:13.308254	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	3	12	MENSAL
62	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-03-20	\N	\N	2026-12-15 17:34:13.310126	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	4	12	MENSAL
63	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-04-20	\N	\N	2026-12-15 17:34:13.311662	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	5	12	MENSAL
64	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-05-20	\N	\N	2026-12-15 17:34:13.313722	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	6	12	MENSAL
65	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-06-20	\N	\N	2026-12-15 17:34:13.315274	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	7	12	MENSAL
66	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-07-20	\N	\N	2026-12-15 17:34:13.316632	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	8	12	MENSAL
67	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-08-20	\N	\N	2026-12-15 17:34:13.318091	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	9	12	MENSAL
68	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-09-20	\N	\N	2026-12-15 17:34:13.319618	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	10	12	MENSAL
69	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-10-20	\N	\N	2026-12-15 17:34:13.321097	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	11	12	MENSAL
70	Energia elétrica	DESPESA	Fixas	412.37	BOLETO	PENDENTE	2027-11-20	\N	\N	2026-12-15 17:34:13.322569	\N	44d39b95-4b3c-4ef4-b392-b2dc9e25210d	12	12	MENSAL
71	Distribuidora Sul	DESPESA	Mercadorias	2150.00	BOLETO	PAGO	2026-11-16	2026-11-16	\N	2026-12-15 17:34:13.324125	\N	41965f83-74de-4e55-9dc0-2073209dad3f	1	3	PARCELADO
72	Distribuidora Sul	DESPESA	Mercadorias	2150.00	BOLETO	PENDENTE	2026-12-16	\N	\N	2026-12-15 17:34:13.325561	\N	41965f83-74de-4e55-9dc0-2073209dad3f	2	3	PARCELADO
73	Distribuidora Sul	DESPESA	Mercadorias	2150.00	BOLETO	PENDENTE	2027-01-16	\N	\N	2026-12-15 17:34:13.327111	\N	41965f83-74de-4e55-9dc0-2073209dad3f	3	3	PARCELADO
74	Manutenção da câmara fria	DESPESA	Manutenção	640.00	PIX	VENCIDO	2026-12-11	\N	\N	2026-12-15 17:34:13.328658	\N	\N	\N	\N	\N
75	Venda balcão	RECEITA	Vendas	4380.00	PIX	PAGO	2026-12-15	2026-12-15	\N	2026-12-15 17:34:13.329985	\N	\N	\N	\N	\N
\.


--
-- Data for Name: movimentacao_estoque; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.movimentacao_estoque (id, produto_id, tipo, quantidade, saldo_anterior, saldo_posterior, motivo, observacao, usuario_id, usuario_nome, data) FROM stdin;
1	1	ENTRADA	47.000	0.000	47.000	COMPRA	Distribuidora Sul	1	Alex Morgan	2026-11-05 09:10:00
2	1	SAIDA	13.000	47.000	34.000	VENDA	Balcão	1	Alex Morgan	2026-11-15 15:20:00
3	1	SAIDA	13.000	34.000	21.000	VENDA	Balcão	1	Alex Morgan	2026-11-24 15:21:00
4	1	SAIDA	13.000	21.000	8.000	VENDA	Balcão	1	Alex Morgan	2026-12-03 15:22:00
5	2	ENTRADA	45.000	0.000	45.000	COMPRA	Distribuidora Sul	1	Alex Morgan	2026-11-04 09:10:00
6	2	SAIDA	13.000	45.000	32.000	VENDA	Balcão	1	Alex Morgan	2026-11-16 15:20:00
7	2	SAIDA	13.000	32.000	19.000	VENDA	Balcão	1	Alex Morgan	2026-11-25 15:21:00
8	2	SAIDA	14.000	19.000	5.000	VENDA	Balcão	1	Alex Morgan	2026-12-04 15:22:00
9	3	ENTRADA	66.000	0.000	66.000	COMPRA	Atacado Bom Preço	1	Alex Morgan	2026-11-03 09:10:00
10	3	SAIDA	10.000	66.000	56.000	VENDA	Balcão	1	Alex Morgan	2026-11-17 15:20:00
11	3	SAIDA	10.000	56.000	46.000	VENDA	Balcão	1	Alex Morgan	2026-11-26 15:21:00
12	3	SAIDA	12.000	46.000	34.000	VENDA	Balcão	1	Alex Morgan	2026-12-05 15:22:00
13	4	ENTRADA	72.000	0.000	72.000	COMPRA	Atacado Bom Preço	1	Alex Morgan	2026-11-02 09:10:00
14	4	SAIDA	10.000	72.000	62.000	VENDA	Balcão	1	Alex Morgan	2026-11-18 15:20:00
15	4	SAIDA	10.000	62.000	52.000	VENDA	Balcão	1	Alex Morgan	2026-11-27 15:21:00
16	4	SAIDA	10.000	52.000	42.000	VENDA	Balcão	1	Alex Morgan	2026-12-06 15:22:00
17	5	ENTRADA	49.000	0.000	49.000	COMPRA	Atacado Bom Preço	1	Alex Morgan	2026-11-01 09:10:00
18	5	SAIDA	9.000	49.000	40.000	VENDA	Balcão	1	Alex Morgan	2026-11-15 15:20:00
19	5	SAIDA	9.000	40.000	31.000	VENDA	Balcão	1	Alex Morgan	2026-11-24 15:21:00
20	5	SAIDA	9.000	31.000	22.000	VENDA	Balcão	1	Alex Morgan	2026-12-03 15:22:00
21	6	ENTRADA	103.000	0.000	103.000	COMPRA	Distribuidora Sul	1	Alex Morgan	2026-10-31 09:10:00
22	6	SAIDA	14.000	103.000	89.000	VENDA	Balcão	1	Alex Morgan	2026-11-16 15:20:00
23	6	SAIDA	14.000	89.000	75.000	VENDA	Balcão	1	Alex Morgan	2026-11-25 15:21:00
24	6	SAIDA	15.000	75.000	60.000	VENDA	Balcão	1	Alex Morgan	2026-12-04 15:22:00
25	7	ENTRADA	149.000	0.000	149.000	COMPRA	Laticínios Serra	1	Alex Morgan	2026-10-30 09:10:00
26	7	SAIDA	17.000	149.000	132.000	VENDA	Balcão	1	Alex Morgan	2026-11-17 15:20:00
27	7	SAIDA	17.000	132.000	115.000	VENDA	Balcão	1	Alex Morgan	2026-11-26 15:21:00
28	7	SAIDA	19.000	115.000	96.000	VENDA	Balcão	1	Alex Morgan	2026-12-05 15:22:00
29	8	ENTRADA	28.000	0.000	28.000	COMPRA	Laticínios Serra	1	Alex Morgan	2026-10-29 09:10:00
30	8	SAIDA	7.000	28.000	21.000	VENDA	Balcão	1	Alex Morgan	2026-11-18 15:20:00
31	8	SAIDA	7.000	21.000	14.000	VENDA	Balcão	1	Alex Morgan	2026-11-27 15:21:00
32	8	SAIDA	8.000	14.000	6.000	VENDA	Balcão	1	Alex Morgan	2026-12-06 15:22:00
33	9	ENTRADA	29.000	0.000	29.000	COMPRA	Laticínios Serra	1	Alex Morgan	2026-10-28 09:10:00
34	9	SAIDA	8.000	29.000	21.000	VENDA	Balcão	1	Alex Morgan	2026-11-15 15:20:00
35	9	SAIDA	8.000	21.000	13.000	VENDA	Balcão	1	Alex Morgan	2026-11-24 15:21:00
36	9	SAIDA	10.000	13.000	3.000	VENDA	Balcão	1	Alex Morgan	2026-12-03 15:22:00
37	10	ENTRADA	103.000	0.000	103.000	COMPRA	Limpa Tudo	1	Alex Morgan	2026-10-27 09:10:00
38	10	SAIDA	14.000	103.000	89.000	VENDA	Balcão	1	Alex Morgan	2026-11-16 15:20:00
39	10	SAIDA	14.000	89.000	75.000	VENDA	Balcão	1	Alex Morgan	2026-11-25 15:21:00
40	10	SAIDA	14.000	75.000	61.000	VENDA	Balcão	1	Alex Morgan	2026-12-04 15:22:00
41	11	ENTRADA	29.000	0.000	29.000	COMPRA	Limpa Tudo	1	Alex Morgan	2026-10-26 09:10:00
42	11	SAIDA	9.000	29.000	20.000	VENDA	Balcão	1	Alex Morgan	2026-11-17 15:20:00
43	11	SAIDA	9.000	20.000	11.000	VENDA	Balcão	1	Alex Morgan	2026-11-26 15:21:00
44	11	SAIDA	11.000	11.000	0.000	VENDA	Balcão	1	Alex Morgan	2026-12-05 15:22:00
45	12	ENTRADA	41.000	0.000	41.000	COMPRA	Limpa Tudo	1	Alex Morgan	2026-10-25 09:10:00
46	12	SAIDA	9.000	41.000	32.000	VENDA	Balcão	1	Alex Morgan	2026-11-18 15:20:00
47	12	SAIDA	9.000	32.000	23.000	VENDA	Balcão	1	Alex Morgan	2026-11-27 15:21:00
48	12	SAIDA	9.000	23.000	14.000	VENDA	Balcão	1	Alex Morgan	2026-12-06 15:22:00
49	13	ENTRADA	179.000	0.000	179.000	COMPRA	Bebidas Rio	1	Alex Morgan	2026-10-24 09:10:00
50	13	SAIDA	19.000	179.000	160.000	VENDA	Balcão	1	Alex Morgan	2026-11-15 15:20:00
51	13	SAIDA	19.000	160.000	141.000	VENDA	Balcão	1	Alex Morgan	2026-11-24 15:21:00
52	13	SAIDA	21.000	141.000	120.000	VENDA	Balcão	1	Alex Morgan	2026-12-03 15:22:00
53	14	ENTRADA	52.000	0.000	52.000	COMPRA	Bebidas Rio	1	Alex Morgan	2026-10-23 09:10:00
54	14	SAIDA	11.000	52.000	41.000	VENDA	Balcão	1	Alex Morgan	2026-11-16 15:20:00
55	14	SAIDA	11.000	41.000	30.000	VENDA	Balcão	1	Alex Morgan	2026-11-25 15:21:00
56	14	SAIDA	12.000	30.000	18.000	VENDA	Balcão	1	Alex Morgan	2026-12-04 15:22:00
57	15	ENTRADA	52.000	0.000	52.000	COMPRA	Bebidas Rio	1	Alex Morgan	2026-10-22 09:10:00
58	15	SAIDA	8.000	52.000	44.000	VENDA	Balcão	1	Alex Morgan	2026-11-17 15:20:00
59	15	SAIDA	8.000	44.000	36.000	VENDA	Balcão	1	Alex Morgan	2026-11-26 15:21:00
60	15	SAIDA	10.000	36.000	26.000	VENDA	Balcão	1	Alex Morgan	2026-12-05 15:22:00
61	16	ENTRADA	39.000	0.000	39.000	COMPRA	Ceasa	1	Alex Morgan	2026-10-21 09:10:00
62	16	SAIDA	8.000	39.000	31.000	VENDA	Balcão	1	Alex Morgan	2026-11-18 15:20:00
63	16	SAIDA	8.000	31.000	23.000	VENDA	Balcão	1	Alex Morgan	2026-11-27 15:21:00
64	16	SAIDA	8.000	23.000	15.000	VENDA	Balcão	1	Alex Morgan	2026-12-06 15:22:00
65	17	ENTRADA	27.000	0.000	27.000	COMPRA	Ceasa	1	Alex Morgan	2026-10-20 09:10:00
66	17	SAIDA	6.000	27.000	21.000	VENDA	Balcão	1	Alex Morgan	2026-11-15 15:20:00
67	17	SAIDA	6.000	21.000	15.000	VENDA	Balcão	1	Alex Morgan	2026-11-24 15:21:00
68	17	SAIDA	6.000	15.000	9.000	VENDA	Balcão	1	Alex Morgan	2026-12-03 15:22:00
69	18	ENTRADA	42.000	0.000	42.000	COMPRA	Granja Feliz	1	Alex Morgan	2026-10-19 09:10:00
70	18	SAIDA	7.000	42.000	35.000	VENDA	Balcão	1	Alex Morgan	2026-11-16 15:20:00
71	18	SAIDA	7.000	35.000	28.000	VENDA	Balcão	1	Alex Morgan	2026-11-25 15:21:00
72	18	SAIDA	8.000	28.000	20.000	VENDA	Balcão	1	Alex Morgan	2026-12-04 15:22:00
73	1	AJUSTE	2.000	8.000	6.000	INVENTARIO	Contagem	1	Alex Morgan	2026-12-10 18:00:00
74	1	ENTRADA	48.000	6.000	54.000	COMPRA	Distribuidora Sul	1	Alex Morgan	2026-12-15 17:22:13.198786
75	1	SAIDA	46.000	54.000	8.000	VENDA	Balcão	1	Alex Morgan	2026-12-15 17:29:13.200516
76	7	SAIDA	12.000	96.000	84.000	VENDA	Balcão	1	Alex Morgan	2026-12-15 14:34:13.20218
77	7	ENTRADA	12.000	84.000	96.000	COMPRA	Laticínios Serra	1	Alex Morgan	2026-12-15 15:34:13.203727
78	9	SAIDA	1.000	3.000	2.000	PERDA	Vencido na geladeira	1	Alex Morgan	2026-12-14 08:30:00
79	9	ENTRADA	1.000	2.000	3.000	DEVOLUCAO	Cliente devolveu	1	Alex Morgan	2026-12-14 10:00:00
\.


--
-- Data for Name: produto; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.produto (id, nome, codigo, codigo_barras, categoria, descricao, unidade_medida, preco_custo, preco_venda, quantidade_estoque, estoque_minimo, fornecedor, localizacao, ativo, data_criacao, data_atualizacao, foto_arquivo, foto_atualizada_em) FROM stdin;
11	Papel toalha 2 rolos	PAP-002	7896110005140	Limpeza	\N	PCT	4.30	7.49	0.000	10.000	Limpa Tudo	Prateleira C2	t	2026-12-15 17:34:13.124377	\N	\N	\N
19	Biscoito recheado 140 g	BIS-140	7896058200018	Mercearia	\N	UN	1.80	2.99	0.000	0.000	Distribuidora Sul	Prateleira A5	f	2026-12-15 17:34:13.210497	\N	\N	\N
1	Café torrado 500 g	CAF-500	7891234567895	Mercearia	\N	UN	13.58	21.90	8.000	20.000	Distribuidora Sul	Prateleira B2	t	2026-12-15 17:34:13.001896	2026-12-15 17:34:13.349052	\N	\N
2	Açúcar cristal 1 kg	ACU-001	7891000100103	Mercearia	\N	UN	3.62	5.49	5.000	30.000	Distribuidora Sul	Prateleira B1	t	2026-12-15 17:34:13.038837	2026-12-15 17:34:13.351142	\N	\N
3	Arroz tipo 1 5 kg	ARR-005	7896006711155	Mercearia	\N	UN	19.80	27.50	34.000	15.000	Atacado Bom Preço	Prateleira A1	t	2026-12-15 17:34:13.050533	2026-12-15 17:34:13.351357	\N	\N
4	Feijão carioca 1 kg	FEI-001	7896006751014	Mercearia	\N	UN	5.90	8.79	42.000	20.000	Atacado Bom Preço	Prateleira A2	t	2026-12-15 17:34:13.060934	2026-12-15 17:34:13.351547	\N	\N
5	Óleo de soja 900 ml	OLE-900	7891107101621	Mercearia	\N	UN	4.95	7.29	22.000	18.000	Atacado Bom Preço	Prateleira A3	t	2026-12-15 17:34:13.071	2026-12-15 17:34:13.351793	\N	\N
6	Macarrão espaguete 500 g	MAC-500	7896022204013	Mercearia	\N	UN	2.80	4.49	60.000	25.000	Distribuidora Sul	Prateleira A4	t	2026-12-15 17:34:13.081854	2026-12-15 17:34:13.35198	\N	\N
7	Leite integral 1 L	LEI-001	7891025101015	Laticínios	\N	UN	4.10	5.99	96.000	40.000	Laticínios Serra	Câmara fria	t	2026-12-15 17:34:13.091255	2026-12-15 17:34:13.352173	\N	\N
8	Queijo muçarela	QUE-MUC	2000000000107	Laticínios	\N	KG	32.00	49.90	6.000	4.000	Laticínios Serra	Câmara fria	t	2026-12-15 17:34:13.09977	2026-12-15 17:34:13.352306	\N	\N
9	Iogurte natural 170 g	IOG-170	7891025115012	Laticínios	\N	UN	1.90	3.29	3.000	12.000	Laticínios Serra	Geladeira 2	t	2026-12-15 17:34:13.108157	2026-12-15 17:34:13.352455	\N	\N
10	Detergente 500 ml	DET-500	7891024134702	Limpeza	\N	UN	1.65	2.79	61.000	24.000	Limpa Tudo	Prateleira C1	t	2026-12-15 17:34:13.116016	2026-12-15 17:34:13.352603	\N	\N
12	Sabão em pó 1 kg	SAB-001	7891150064171	Limpeza	\N	UN	8.90	13.99	14.000	8.000	Limpa Tudo	Prateleira C3	t	2026-12-15 17:34:13.132038	2026-12-15 17:34:13.352779	\N	\N
13	Água mineral 1,5 L	AGU-150	7896065200017	Bebidas	\N	UN	1.20	2.49	120.000	48.000	Bebidas Rio	Depósito	t	2026-12-15 17:34:13.140648	2026-12-15 17:34:13.352889	\N	\N
14	Refrigerante cola 2 L	REF-200	7894900011517	Bebidas	\N	UN	6.40	9.99	18.000	24.000	Bebidas Rio	Depósito	t	2026-12-15 17:34:13.150617	2026-12-15 17:34:13.354145	\N	\N
15	Suco de uva 1 L	SUC-UVA	7896000560018	Bebidas	\N	UN	7.10	11.50	26.000	12.000	Bebidas Rio	Depósito	t	2026-12-15 17:34:13.159447	2026-12-15 17:34:13.35436	\N	\N
16	Banana prata	BAN-KG	2000000000206	Hortifrúti	\N	KG	3.20	5.99	15.000	10.000	Ceasa	Bancada	t	2026-12-15 17:34:13.167831	2026-12-15 17:34:13.354514	\N	\N
17	Tomate	TOM-KG	2000000000305	Hortifrúti	\N	KG	4.50	7.99	9.000	8.000	Ceasa	Bancada	t	2026-12-15 17:34:13.177656	2026-12-15 17:34:13.354632	\N	\N
18	Ovos brancos dúzia	OVO-DZ	7896048200011	Hortifrúti	\N	DZ	8.20	12.90	20.000	10.000	Granja Feliz	Bancada	t	2026-12-15 17:34:13.187991	2026-12-15 17:34:13.354756	\N	\N
\.


--
-- Name: atividade_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.atividade_id_seq', 6, true);


--
-- Name: lancamento_financeiro_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lancamento_financeiro_id_seq', 75, true);


--
-- Name: movimentacao_estoque_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.movimentacao_estoque_id_seq', 79, true);


--
-- Name: produto_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.produto_id_seq', 19, true);


--
-- Name: usuario_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuario_id_seq', 1, true);


--
-- Name: atividade atividade_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atividade
    ADD CONSTRAINT atividade_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history flyway_schema_history_pk; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flyway_schema_history
    ADD CONSTRAINT flyway_schema_history_pk PRIMARY KEY (installed_rank);


--
-- Name: lancamento_financeiro lancamento_financeiro_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lancamento_financeiro
    ADD CONSTRAINT lancamento_financeiro_pkey PRIMARY KEY (id);


--
-- Name: movimentacao_estoque movimentacao_estoque_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao_estoque
    ADD CONSTRAINT movimentacao_estoque_pkey PRIMARY KEY (id);


--
-- Name: produto produto_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.produto
    ADD CONSTRAINT produto_pkey PRIMARY KEY (id);


--
-- Name: produto uk_produto_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.produto
    ADD CONSTRAINT uk_produto_codigo UNIQUE (codigo);


--
-- Name: usuario uk_usuario_login; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT uk_usuario_login UNIQUE (login);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history_s_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX flyway_schema_history_s_idx ON public.flyway_schema_history USING btree (success);


--
-- Name: idx_atividade_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_atividade_data ON public.atividade USING btree (data DESC);


--
-- Name: idx_atividade_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_atividade_usuario ON public.atividade USING btree (usuario_id);


--
-- Name: idx_lancamento_categoria; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lancamento_categoria ON public.lancamento_financeiro USING btree (categoria);


--
-- Name: idx_lancamento_data_vencimento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lancamento_data_vencimento ON public.lancamento_financeiro USING btree (data_vencimento);


--
-- Name: idx_lancamento_grupo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lancamento_grupo ON public.lancamento_financeiro USING btree (grupo_id);


--
-- Name: idx_lancamento_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lancamento_status ON public.lancamento_financeiro USING btree (status);


--
-- Name: idx_lancamento_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lancamento_tipo ON public.lancamento_financeiro USING btree (tipo);


--
-- Name: idx_movimentacao_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimentacao_data ON public.movimentacao_estoque USING btree (data);


--
-- Name: idx_movimentacao_produto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimentacao_produto ON public.movimentacao_estoque USING btree (produto_id);


--
-- Name: idx_produto_categoria; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_produto_categoria ON public.produto USING btree (categoria);


--
-- Name: idx_produto_codigo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_produto_codigo ON public.produto USING btree (codigo);


--
-- Name: idx_produto_nome; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_produto_nome ON public.produto USING btree (nome);


--
-- Name: idx_usuario_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_login ON public.usuario USING btree (login);


--
-- Name: idx_usuario_nome; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_nome ON public.usuario USING btree (nome);


--
-- Name: atividade fk_atividade_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atividade
    ADD CONSTRAINT fk_atividade_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuario(id) ON DELETE SET NULL;


--
-- Name: movimentacao_estoque fk_movimentacao_produto; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao_estoque
    ADD CONSTRAINT fk_movimentacao_produto FOREIGN KEY (produto_id) REFERENCES public.produto(id) ON DELETE CASCADE;


--
-- Name: movimentacao_estoque fk_movimentacao_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao_estoque
    ADD CONSTRAINT fk_movimentacao_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuario(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict WTKuFndSdLaCmF5eSRqV6QPTPnNCeOI6WhIzRXloPLcWWnKXgwELEhpT2ZGJx2y

