export const GACHA_POOL: readonly GachaItem[] = [
  // Comunes
  { id: 'barra_clasica', nombre: 'Baguette Clásica Dorada', rareza: 'Común', valorBaguettes: 15 },
  { id: 'bollo_manteca', nombre: 'Bollo de Mantequilla Tibia', rareza: 'Común', valorBaguettes: 18 },
  { id: 'ust_basico', nombre: 'Plantilla .UST de Práctica', rareza: 'Común', valorBaguettes: 20 },

  // Raros
  { id: 'teto_utau_vcv', nombre: 'Kasane Teto · UTAU VCV', rareza: 'Raro', valorBaguettes: 50 },
  { id: 'defoko_utau', nombre: 'Utane Uta (Defoko) · UTAU', rareza: 'Raro', valorBaguettes: 50 },
  { id: 'brioche_rulos', nombre: 'Brioche con Rulos de Teto', rareza: 'Raro', valorBaguettes: 45 },

  // Épicos
  { id: 'miku_escenario', nombre: 'Hatsune Miku · Escenario Digital', rareza: 'Épico', valorBaguettes: 125 },
  { id: 'rin_len_duo', nombre: 'Kagamine Rin & Len · Dúo', rareza: 'Épico', valorBaguettes: 130 },
  { id: 'luka_armonia', nombre: 'Megurine Luka · Armonía', rareza: 'Épico', valorBaguettes: 125 },
  { id: 'adachi_rei_synth', nombre: 'Adachi Rei · Unidad Sintética', rareza: 'Épico', valorBaguettes: 135 },

  // Legendarios
  { id: 'teto_diva_55', nombre: 'Kasane Teto · 55 Baguettes Supremas', rareza: 'Legendario', valorBaguettes: 350 },
  { id: 'encore_vocal_utau', nombre: 'Encore Conjunto · UTAU & Vocaloid', rareza: 'Legendario', valorBaguettes: 380 }
] as const
