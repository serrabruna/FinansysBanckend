export function normalizarCnpj(cnpj: string): string {
  return cnpj.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function validarCnpj(cnpjBruto: string): boolean {
  const cnpj = normalizarCnpj(cnpjBruto);

  // 12 caracteres alfanuméricos + 2 dígitos verificadores numéricos
  if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) {
    return false;
  }

  // Rejeita sequências de 14 caracteres idênticos (ex: 00000000000000)
  if (/^([A-Z0-9])\1{13}$/.test(cnpj)) {
    return false;
  }

  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const valorCaractere = (char: string): number => char.charCodeAt(0) - 48;

  const calcularDigito = (base: string, pesos: number[]): number => {
    let soma = 0;
    for (let i = 0; i < pesos.length; i++) {
      soma += valorCaractere(base[i]) * pesos[i];
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const dv1 = calcularDigito(cnpj.slice(0, 12), pesos1);
  const dv2 = calcularDigito(cnpj.slice(0, 12) + String(dv1), pesos2);

  return Number(cnpj[12]) === dv1 && Number(cnpj[13]) === dv2;
}