// Segurança Social — Declaração Mensal de Remunerações (DMR)
// Formato XML para upload em www.seg-social.pt

const SS_ENDPOINT = "https://app.seg-social.pt/sso/login";

export interface RemuneracaoDMR {
  niss: string;
  nome: string;
  salarioBruto: number;
  descontoSS: number; // 11%
  remuneracaoBase: number;
  diasTrabalhados: number;
  codigoCategoria: string; // "01" trabalhador, "02" gerente/sócio
}

export function gerarXMLDMR(
  nissEntidade: string,
  nifEntidade: string,
  periodo: { ano: number; mes: number },
  remuneracoes: RemuneracaoDMR[]
): string {
  const periodoStr = `${periodo.ano}${String(periodo.mes).padStart(2, "0")}`;
  const totalMassa = remuneracoes.reduce((s, r) => s + r.salarioBruto, 0);

  const trabalhadores = remuneracoes.map((r) => `
  <Trabalhador>
    <NISS>${r.niss}</NISS>
    <Nome>${r.nome}</Nome>
    <CodigoCategoria>${r.codigoCategoria}</CodigoCategoria>
    <DiasRemunerados>${r.diasTrabalhados}</DiasRemunerados>
    <RemuneracaoBase>${r.remuneracaoBase.toFixed(2)}</RemuneracaoBase>
    <RemOutros>0.00</RemOutros>
    <SubAlim>0.00</SubAlim>
    <ContribuicaoTrabalhador>${r.descontoSS.toFixed(2)}</ContribuicaoTrabalhador>
  </Trabalhador>`).join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<DMR xmlns="http://www.seg-social.pt/dmr"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Cabecalho>
    <NISSEntidade>${nissEntidade}</NISSEntidade>
    <NIFEntidade>${nifEntidade}</NIFEntidade>
    <Periodo>${periodoStr}</Periodo>
    <TotalTrabalhadores>${remuneracoes.length}</TotalTrabalhadores>
    <MassaSalarial>${totalMassa.toFixed(2)}</MassaSalarial>
  </Cabecalho>
  <Trabalhadores>${trabalhadores}
  </Trabalhadores>
</DMR>`;
}

export function gerarCSVDMR(
  nissEntidade: string,
  periodo: { ano: number; mes: number },
  remuneracoes: RemuneracaoDMR[]
): string {
  const periodoStr = `${periodo.ano}${String(periodo.mes).padStart(2, "0")}`;
  const linhas = [
    `NISS Entidade;Período;NISS Trabalhador;Nome;Categoria;Dias;Rem. Base;Contribuição Trabalhador`,
    ...remuneracoes.map((r) =>
      [nissEntidade, periodoStr, r.niss, r.nome, r.codigoCategoria,
        r.diasTrabalhados, r.remuneracaoBase.toFixed(2), r.descontoSS.toFixed(2)].join(";")
    ),
  ];
  return linhas.join("\r\n");
}

// Calcular contribuições SS
export function calcularSS(salarioBruto: number) {
  const taxaEmpregado = 0.11;
  const taxaEntidade = 0.2375;
  return {
    descontoEmpregado: Math.round(salarioBruto * taxaEmpregado * 100) / 100,
    contribuicaoEntidade: Math.round(salarioBruto * taxaEntidade * 100) / 100,
    custoTotal: Math.round(salarioBruto * (1 + taxaEntidade) * 100) / 100,
  };
}
