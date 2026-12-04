const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const longFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDateLong = (iso: string) => longFmt.format(new Date(iso));
export const hoursLabel = (h: number) => (h === 1 ? "1 hora" : `${h} horas`);
