export interface SchoolData {
  Escola: string;
  IEE_24: number;
  Meta_24: number;
  IEE_25: number;
  Meta_25: number;
  Variacao_24_25: number;
  Gap_Meta_25: number;
  Regressao_Critica: boolean;
  Nao_Atingiu_Meta_Antiga: boolean;
  Atingiu_IQ: boolean;
}

const rawData = [
  {"Escola": "ISABEL DO CARMO NOGUEIRA", "IEE_24": 7.59, "Meta_24": 7.52, "IEE_25": 7.76, "Meta_25": 8.04},
  {"Escola": "JOAO KOLENDA LEMOS", "IEE_24": 7.00, "Meta_24": 6.70, "IEE_25": 6.65, "Meta_25": 7.51},
  {"Escola": "DR ANGELO PAZ DA SILVA", "IEE_24": 7.54, "Meta_24": 7.29, "IEE_25": 6.97, "Meta_25": 8.01},
  {"Escola": "PROF ORLANDO PIRES", "IEE_24": 7.22, "Meta_24": 7.33, "IEE_25": 7.15, "Meta_25": 7.89},
  {"Escola": "MARIA APARECIDA ARANTES VASQUES", "IEE_24": 7.84, "Meta_24": 7.65, "IEE_25": 7.41, "Meta_25": 8.28},
  {"Escola": "PROF MOACYR DE ALMEIDA", "IEE_24": 8.04, "Meta_24": 7.03, "IEE_25": 7.16, "Meta_25": 8.45},
  {"Escola": "PROFA GILDA PIORINI MOLICA", "IEE_24": 7.35, "Meta_24": 7.34, "IEE_25": 6.94, "Meta_25": 7.83},
  {"Escola": "PADRE ZEZINHO", "IEE_24": 7.92, "Meta_24": 6.97, "IEE_25": 7.87, "Meta_25": 8.34},
  {"Escola": "DR FRANCISCO DE ASSIS CESAR", "IEE_24": 7.22, "Meta_24": 7.17, "IEE_25": 7.29, "Meta_25": 7.71},
  {"Escola": "ARTHUR DE ANDRADE", "IEE_24": 7.56, "Meta_24": 6.97, "IEE_25": 6.65, "Meta_25": 8.01},
  {"Escola": "RACHEL DE AGUIAR LOBERTO", "IEE_24": 7.45, "Meta_24": 7.41, "IEE_25": 6.88, "Meta_25": 7.92},
  {"Escola": "PROF FELIX ADIB MIGUEL", "IEE_24": 7.04, "Meta_24": 7.09, "IEE_25": 7.14, "Meta_25": 7.56},
  {"Escola": "ABDIAS JUNIOR SANTIAGO E SILVA", "IEE_24": 6.83, "Meta_24": 7.04, "IEE_25": 7.45, "Meta_25": 7.36},
  {"Escola": "VITO ARDITO", "IEE_24": 7.30, "Meta_24": 7.38, "IEE_25": 7.09, "Meta_25": 7.96},
  {"Escola": "PROFA MARIA ZARA MINE RENOLDI", "IEE_24": 6.64, "Meta_24": 7.12, "IEE_25": 7.37, "Meta_25": 7.19},
  {"Escola": "PADRE MARIO ANTONIO BONOTTI", "IEE_24": 7.40, "Meta_24": 7.04, "IEE_25": 7.23, "Meta_25": 7.87},
  {"Escola": "JOAO CESARIO", "IEE_24": 7.15, "Meta_24": 7.06, "IEE_25": 6.80, "Meta_25": 7.82},
  {"Escola": "PROFA JULIETA REALE VIEIRA", "IEE_24": 6.63, "Meta_24": 5.98, "IEE_25": 6.75, "Meta_25": 7.37},
  {"Escola": "PROFA YVONE APPARECIDA ARANTES", "IEE_24": 7.84, "Meta_24": 6.88, "IEE_25": 7.48, "Meta_25": 8.43},
  {"Escola": "PROFA RUTH AZEVEDO ROMEIRO", "IEE_24": 7.10, "Meta_24": 7.08, "IEE_25": 6.97, "Meta_25": 7.60},
  {"Escola": "PROF ALEXANDRE MACHADO SALGADO", "IEE_24": 6.38, "Meta_24": 6.57, "IEE_25": 7.24, "Meta_25": 7.15},
  {"Escola": "PROFA MARIA HELENA RIBEIRO VILELA", "IEE_24": 7.27, "Meta_24": 6.89, "IEE_25": 6.12, "Meta_25": 7.93},
  {"Escola": "PROF PAULO FREIRE", "IEE_24": 7.32, "Meta_24": 6.52, "IEE_25": 7.13, "Meta_25": 7.80},
  {"Escola": "PROF ELIAS BARGIS MATHIAS", "IEE_24": 6.69, "Meta_24": 7.12, "IEE_25": 6.40, "Meta_25": 7.42},
  {"Escola": "DR ANDRE FRANCO MONTORO", "IEE_24": 7.39, "Meta_24": 7.19, "IEE_25": 6.96, "Meta_25": 7.86},
  {"Escola": "PROF AUGUSTO CESAR RIBEIRO", "IEE_24": 7.15, "Meta_24": 7.28, "IEE_25": 7.27, "Meta_25": 7.65},
  {"Escola": "PROF LAURO VICENTE DE AZEVEDO", "IEE_24": 6.45, "Meta_24": 6.72, "IEE_25": 7.34, "Meta_25": 7.21},
  {"Escola": "SERAFIM FERREIRA SR SARA", "IEE_24": 7.12, "Meta_24": 7.00, "IEE_25": 7.00, "Meta_25": 7.62},
  {"Escola": "DULCE PEDROSA ROMEIRO GUIMARAES", "IEE_24": 8.92, "Meta_24": 7.24, "IEE_25": 8.38, "Meta_25": 9.25},
  {"Escola": "PROFA MADALENA CALTABIANO SALUM", "IEE_24": 7.44, "Meta_24": 6.91, "IEE_25": 6.76, "Meta_25": 8.08},
  {"Escola": "PROF JOAQUIM PEREIRA DA SILVA", "IEE_24": 7.06, "Meta_24": 7.21, "IEE_25": 7.49, "Meta_25": 7.56},
  {"Escola": "PROFA MARIA APARECIDA CAMARGO", "IEE_24": 6.87, "Meta_24": 8.21, "IEE_25": 7.03, "Meta_25": 7.58},
  {"Escola": "JOSE GONCALVES DA SILVA", "IEE_24": 6.96, "Meta_24": 7.13, "IEE_25": 6.95, "Meta_25": 7.65},
  {"Escola": "PROF MARIO DE ASSIS CESAR", "IEE_24": 6.97, "Meta_24": 7.03, "IEE_25": 6.16, "Meta_25": 7.67},
  {"Escola": "PROFA REGINA CELIA MADUREIRA", "IEE_24": 6.47, "Meta_24": 6.84, "IEE_25": 6.32, "Meta_25": 7.22},
  {"Escola": "MADUREIRA SALGADO DONA MINICA", "IEE_24": 6.99, "Meta_24": 6.67, "IEE_25": 6.91, "Meta_25": 7.69},
  {"Escola": "PROFA ODETE CORREA MADUREIRA", "IEE_24": 7.39, "Meta_24": 7.03, "IEE_25": 6.61, "Meta_25": 7.87}
];

export const getSchoolsData = (): SchoolData[] => {
  return rawData.map(school => {
    const Variacao_24_25 = Number((school.IEE_25 - school.IEE_24).toFixed(2));
    const Gap_Meta_25 = Number((school.IEE_25 - school.Meta_25).toFixed(2));
    
    const Regressao_Critica = school.IEE_25 < school.IEE_24;
    const Nao_Atingiu_Meta_Antiga = school.IEE_25 < school.Meta_24;
    const Atingiu_IQ = school.IEE_25 >= 7.10;
    
    return {
      ...school,
      Variacao_24_25,
      Gap_Meta_25,
      Regressao_Critica,
      Nao_Atingiu_Meta_Antiga,
      Atingiu_IQ
    };
  });
};
