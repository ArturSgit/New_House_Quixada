type PropertySpecifications = Record<string, unknown>;

const yesNo = (value: unknown) => value ? 'Sim' : 'Não';
const present = (value: unknown) => value !== undefined && value !== null && value !== '';

export function formatPropertySpecifications(
  type: string,
  specifications: PropertySpecifications = {},
): Array<[string, string]> {
  const entries: Array<[string, unknown]> = type === 'Quarto'
    ? [
        ['Imóvel', specifications.tipoImovelOrigem],
        ['Disponibilidade', specifications.tipoQuarto === 'COMPARTILHADO' ? 'Compartilhado' : 'Individual'],
        ['Suíte', present(specifications.suite) ? yesNo(specifications.suite) : undefined],
      ]
    : [
        ['Quartos', specifications.quantidadeQuartos],
        ['Suítes', specifications.suites],
        ['Banheiros', specifications.banheiros],
        ['Garagem', present(specifications.garagem) ? yesNo(specifications.garagem) : undefined],
        ['Sala', present(specifications.sala) ? yesNo(specifications.sala) : undefined],
        ['Cozinha', present(specifications.cozinha) ? yesNo(specifications.cozinha) : undefined],
        ['Despensa', present(specifications.despensa) ? yesNo(specifications.despensa) : undefined],
        ['Quintal', present(specifications.quintal) ? yesNo(specifications.quintal) : undefined],
        ...(type === 'Casa'
          ? [['Andares', typeof specifications.possuiMaisDeUmAndar === 'boolean'
              ? specifications.possuiMaisDeUmAndar ? specifications.quantidadeAndares : 'Térrea'
              : undefined] as [string, unknown]]
          : type === 'Apartamento'
            ? [['Andar', specifications.andar === 0 ? 'Térreo' : specifications.andar] as [string, unknown]]
            : type === 'Kitnet'
              ? [['Andar', typeof specifications.estaEmAndar === 'boolean'
                  ? specifications.estaEmAndar ? specifications.andar : 'Térreo'
                  : undefined] as [string, unknown]]
              : []),
      ];

  return entries
    .filter(([, value]) => present(value))
    .map(([label, value]) => [label, String(value)]);
}
