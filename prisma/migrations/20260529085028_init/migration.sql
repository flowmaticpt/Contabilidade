-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "nif" TEXT NOT NULL,
    "niss" TEXT,
    "morada" TEXT,
    "codigoPostal" TEXT,
    "localidade" TEXT,
    "cae" TEXT,
    "regimeIva" TEXT NOT NULL DEFAULT 'MENSAL',
    "inicio" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "email" TEXT,
    "telefone" TEXT,
    "iban" TEXT,
    "capital" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Socio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "nif" TEXT NOT NULL,
    "niss" TEXT,
    "quota" REAL NOT NULL,
    "email" TEXT,
    "gerente" BOOLEAN NOT NULL DEFAULT true,
    "empresaId" TEXT NOT NULL,
    CONSTRAINT "Socio_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "nif" TEXT,
    "morada" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Fornecedor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "nif" TEXT,
    "morada" TEXT,
    "email" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Fatura" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" TEXT NOT NULL,
    "atcud" TEXT,
    "tipo" TEXT NOT NULL DEFAULT 'FATURA',
    "data" DATETIME NOT NULL,
    "dataVenc" DATETIME,
    "clienteId" TEXT,
    "subtotal" REAL NOT NULL,
    "ivaTotal" REAL NOT NULL,
    "total" REAL NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'EMITIDA',
    "observacoes" TEXT,
    "comunicadaAt" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Fatura_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LinhaFatura" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "faturaId" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "quantidade" REAL NOT NULL,
    "precoUnit" REAL NOT NULL,
    "taxaIva" REAL NOT NULL DEFAULT 23,
    "subtotal" REAL NOT NULL,
    "iva" REAL NOT NULL,
    "total" REAL NOT NULL,
    CONSTRAINT "LinhaFatura_faturaId_fkey" FOREIGN KEY ("faturaId") REFERENCES "Fatura" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Despesa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "data" DATETIME NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "contaSnc" TEXT,
    "fornecedorId" TEXT,
    "subtotal" REAL NOT NULL,
    "iva" REAL NOT NULL DEFAULT 0,
    "total" REAL NOT NULL,
    "documento" TEXT,
    "estado" TEXT NOT NULL DEFAULT 'PENDENTE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Despesa_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Funcionario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "nif" TEXT NOT NULL,
    "niss" TEXT,
    "categoria" TEXT NOT NULL DEFAULT 'GERENTE',
    "salarioBase" REAL NOT NULL,
    "taxaIrs" REAL NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "dataInicio" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Remuneracao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "funcionarioId" TEXT NOT NULL,
    "mes" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "salarioBase" REAL NOT NULL,
    "subsidios" REAL NOT NULL DEFAULT 0,
    "descontosIrs" REAL NOT NULL,
    "descontoSsEmp" REAL NOT NULL,
    "contribSsEnt" REAL NOT NULL,
    "liquido" REAL NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'PROCESSADO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Remuneracao_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lancamento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "data" DATETIME NOT NULL,
    "descricao" TEXT NOT NULL,
    "contaDb" TEXT NOT NULL,
    "contaCr" TEXT NOT NULL,
    "valor" REAL NOT NULL,
    "faturaId" TEXT,
    "despesaId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Lancamento_faturaId_fkey" FOREIGN KEY ("faturaId") REFERENCES "Fatura" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Lancamento_despesaId_fkey" FOREIGN KEY ("despesaId") REFERENCES "Despesa" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PeriodoIVA" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER,
    "trimestre" INTEGER,
    "ivaLiquidado" REAL NOT NULL DEFAULT 0,
    "ivaDedutivel" REAL NOT NULL DEFAULT 0,
    "ivaPagar" REAL NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'ABERTO',
    "dataSubmit" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ObrigacaoFiscal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "prazo" DATETIME NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'PENDENTE',
    "notas" TEXT,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_nif_key" ON "Empresa"("nif");

-- CreateIndex
CREATE UNIQUE INDEX "Fatura_numero_key" ON "Fatura"("numero");
