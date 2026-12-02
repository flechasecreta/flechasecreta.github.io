// Conceito de receita e despesa (01/12/2026, a partir do Orçamento CBIC 2027).
// Empréstimo recebido NÃO é receita e amortização NÃO é despesa: são operações de crédito.
// Juros, IOF, tarifas e TAC continuam sendo despesa. O resultado aparece em três blocos:
// resultado operacional (receitas − despesas), operações de crédito (captação − amortização) e resultado de caixa.
// Os grupos do Orçado × realizado seguem a estrutura do Orçamento 2027 (planilha v14, conferida em 01/12/2026).
window.cbicConceito = (() => {
  const codeOf = (conta) => (String(conta || '').match(/^[\d.]+/) || [''])[0];
  // lançamentos do Sienge
  const ehCaptacao = (r) => codeOf(r.p).startsWith('1.01.08');        // 1.01.08.01 Empréstimos Bancários
  const ehAmortizacao = (r) => codeOf(r.p).startsWith('2.02.01.06');  // 2.02.01.06 Amortização Empréstimos Bancários
  // linhas do fluxo (planilha e realizado agrupado)
  const linhaCaptacao = (classe) => /empr[ée]stimos banc[áa]rios \(entrada\)/i.test(String(classe || ''));
  const linhaAmortizacao = (classe) => /amortiza[çc][ãa]o de empr[ée]stimos/i.test(String(classe || ''));

  // ---- grupos do Orçamento 2027 ----
  const GRUPOS_REC = ['Receita Social', 'CNI', 'Convênios e Projetos', 'Aplicações', 'Patrocínios', 'Outras Receitas', 'Vícios Construtivos', 'Reforma Tributária', 'Reembolsos e devoluções'];
  const GRUPOS_DESP = ['Pessoal', 'Serviços de Terceiros e Assessorias', 'Comunicação', 'Transporte', 'Material', 'Manutenção', 'Software', 'Gerais', 'Viagens', 'Contribuições', 'Eventos', 'Financeiras', 'Encargos', 'Investimentos', 'Convênios', 'Vícios Construtivos', 'Reforma Tributária', 'Adiantamentos'];
  const CONVENIO = (g) => g === 'Convênio SESI' || g === 'Convênio SENAI' || g === 'Convênio ENBPar' || /^Conv[êe]nio /.test(String(g || ''));
  const grupoReceita = (r) => {
    const c = codeOf(r.p);
    if (c.startsWith('1.01.01') || c === '1.01.05.02') return 'Receita Social';            // contribuições associativas e contribuições extras
    if (c === '1.01.02.01') return 'CNI';
    if (c.startsWith('1.01.02') || c === '2.07.01.01') return 'Convênios e Projetos';      // SESI, SENAI, ENBPar e rendimentos dos convênios
    if (c.startsWith('1.01.03')) return 'Aplicações';
    if (c.startsWith('1.01.04')) return 'Patrocínios';
    if (c.startsWith('1.01.07')) return 'Vícios Construtivos';
    if (c.startsWith('1.01.10')) return 'Reforma Tributária';
    if (c.startsWith('1.01')) return 'Outras Receitas';                                     // cursos, inscrições (ENIC), Hub de Dados etc.
    return 'Reembolsos e devoluções';
  };
  const grupoDespesa = (r) => {
    const cc = String(r.c || ''); const c = codeOf(r.p);
    if (CONVENIO(r.g)) return 'Convênios';
    if (cc.startsWith('904 ')) return 'Vícios Construtivos';
    if (cc.startsWith('910 ')) return 'Reforma Tributária';
    if (/ENIC/i.test(cc) && c !== '2.02.01.07') return 'Eventos';                         // o ENIC fica todo em Eventos (como na v14)
    if (c === '2.01.01.08' || c === '2.01.08.01' || c.startsWith('2.06')) return 'Adiantamentos';
    if (c.startsWith('2.01.01')) return 'Pessoal';
    if (c.startsWith('2.01.02') || c.startsWith('2.01.03')) return 'Serviços de Terceiros e Assessorias';
    if (c.startsWith('2.01.04')) return 'Comunicação';
    if (c.startsWith('2.01.05')) return 'Transporte';
    if (c.startsWith('2.01.06')) return 'Material';
    if (c === '2.01.07.03' || c === '2.01.07.04' || c === '2.01.13.04') return 'Manutenção';   // inclui periféricos de hardware
    if (c.startsWith('2.01.07') || c.startsWith('2.01.13')) return 'Software';
    if (c.startsWith('2.01.08') || c.startsWith('2.01.09')) return 'Gerais';                // inclui cooparticipação (2.01.09.04)
    if (c.startsWith('2.01.10')) return 'Viagens';
    if (c.startsWith('2.01.11')) return 'Contribuições';
    if (c.startsWith('2.01.12')) return 'Eventos';
    if (c === '2.02.01.07') return 'Encargos';                                              // juros e IOF das operações de crédito
    if (c.startsWith('2.02')) return 'Financeiras';
    if (c.startsWith('2.03')) return 'Investimentos';
    if (c.startsWith('2.04') || c.startsWith('2.05')) return 'Convênios';
    return 'Adiantamentos';
  };

  // ---- orçamento ----
  // Linhas do conjunto "orcamento": {ano, tipo: 'Receita'|'Despesa'|'Captação'|'Amortização', grupo, anual, porGrupo?: {grupo do Sienge: valor}}.
  // Sem porGrupo, a linha é toda do CBIC Institucional. Linhas antigas (sem "ano") são o orçamento 2026 na estrutura antiga e são ignoradas.
  const grupoBate = (g, sel) => sel === 'Todos' || (sel === 'Convênios' ? g !== 'CBIC Institucional' : g === sel);
  function orcamento(rows, ano, grpSel) {
    const L = (rows || []).filter((o) => String(o.ano) === String(ano));
    const val = (o) => {
      if (o.porGrupo) return Object.entries(o.porGrupo).reduce((s, [g, v]) => s + (grupoBate(g, grpSel) ? Number(v) || 0 : 0), 0);
      return grupoBate('CBIC Institucional', grpSel) ? Number(o.anual) || 0 : 0;
    };
    const m = new Map(); L.forEach((o) => m.set(o.tipo + '|' + o.grupo, (m.get(o.tipo + '|' + o.grupo) || 0) + val(o)));
    return { tem: L.length > 0, de: (tipo, g) => m.get(tipo + '|' + g) || 0, fonte: (L.find((o) => o.fonte) || {}).fonte || '' };
  }

  return { codeOf, ehCaptacao, ehAmortizacao, linhaCaptacao, linhaAmortizacao, GRUPOS_REC, GRUPOS_DESP, grupoReceita, grupoDespesa, orcamento, ehConvenio: CONVENIO };
})();
