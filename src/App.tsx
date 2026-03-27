import React, { useMemo, useState } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, Cell, ScatterChart, Scatter, ZAxis,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ReferenceLine,
  PieChart, Pie
} from 'recharts';
import { AlertTriangle, CheckCircle, TrendingUp, LayoutDashboard, History, Filter, Info, Target, Award, PieChart as PieChartIcon, AlertOctagon, Trophy, SlidersHorizontal, Download, FileDown } from 'lucide-react';
import { getSchoolsData, SchoolData } from './data';
import { cn } from './lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toPng } from 'html-to-image';

const getBase64ImageFromUrl = async (imageUrl: string): Promise<string> => {
  const res = await fetch(imageUrl);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export default function App() {
  const allData = useMemo(() => getSchoolsData(), []);
  
  const [view, setView] = useState<'atual' | 'historico' | 'radar' | 'excelencia' | 'estrategico'>('atual');
  const [filterUrgente, setFilterUrgente] = useState<boolean>(false);
  const [filterRegressao, setFilterRegressao] = useState<boolean>(false);
  const [selectedSchool, setSelectedSchool] = useState<string>('all');

  const data = useMemo(() => {
    let filtered = [...allData];
    if (filterUrgente) {
      filtered = filtered.filter(d => d.Nao_Atingiu_Meta_Antiga);
    }
    if (filterRegressao) {
      filtered = filtered.filter(d => d.Regressao_Critica);
    }
    // Sort by IEE 25 descending for the current view
    return filtered.sort((a, b) => b.IEE_25 - a.IEE_25);
  }, [allData, filterUrgente, filterRegressao]);

  const stats = useMemo(() => {
    const avgEvolucao = allData.reduce((acc, curr) => acc + curr.Variacao_24_25, 0) / allData.length;
    const urgentes = allData.filter(d => d.Nao_Atingiu_Meta_Antiga).length;
    const regressaoCount = allData.filter(d => d.Regressao_Critica).length;
    const escolasAtingiramMeta = allData.filter(d => d.Gap_Meta_25 >= 0).sort((a, b) => a.Escola.localeCompare(b.Escola));
    
    const escolasIQ = allData.filter(d => d.Atingiu_IQ).sort((a, b) => b.IEE_25 - a.IEE_25);
    const taxaExcelencia = ((escolasIQ.length / allData.length) * 100).toFixed(1);
    const escolasEmEsforco = allData.filter(d => d.Gap_Meta_25 >= 0 && !d.Atingiu_IQ).sort((a, b) => b.IEE_25 - a.IEE_25);
    
    return {
      total: allData.length,
      urgentes,
      regressaoCount,
      avgEvolucao: avgEvolucao.toFixed(2),
      atingiramMeta: escolasAtingiramMeta.length,
      escolasAtingiramMeta,
      escolasIQ,
      taxaExcelencia,
      escolasEmEsforco
    };
  }, [allData]);

  const top5Prioritarias = useMemo(() => {
    return [...allData]
      .sort((a, b) => a.Variacao_24_25 - b.Variacao_24_25) // Sort ascending by variation (biggest drops first)
      .slice(0, 5);
  }, [allData]);

  const activeSchoolData = useMemo(() => {
    if (selectedSchool === 'all') return null;
    return allData.find(d => d.Escola === selectedSchool);
  }, [allData, selectedSchool]);

  const historyData = useMemo(() => {
    if (!activeSchoolData) return [];
    return [
      { year: '2024', IEE: activeSchoolData.IEE_24, Meta: activeSchoolData.Meta_24 },
      { year: '2025', IEE: activeSchoolData.IEE_25, Meta: activeSchoolData.Meta_25 }
    ];
  }, [activeSchoolData]);

  const networkAverages = useMemo(() => {
    const total = allData.length;
    return {
      IEE_24: Number((allData.reduce((acc, curr) => acc + curr.IEE_24, 0) / total).toFixed(2)),
      IEE_25: Number((allData.reduce((acc, curr) => acc + curr.IEE_25, 0) / total).toFixed(2)),
      Meta_24: Number((allData.reduce((acc, curr) => acc + curr.Meta_24, 0) / total).toFixed(2)),
      Meta_25: Number((allData.reduce((acc, curr) => acc + curr.Meta_25, 0) / total).toFixed(2)),
    };
  }, [allData]);

  const radarData = useMemo(() => {
    if (!activeSchoolData) return [];
    return [
      { metric: 'IEE 2024', escola: activeSchoolData.IEE_24, media: networkAverages.IEE_24 },
      { metric: 'Meta 2024', escola: activeSchoolData.Meta_24, media: networkAverages.Meta_24 },
      { metric: 'IEE 2025', escola: activeSchoolData.IEE_25, media: networkAverages.IEE_25 },
      { metric: 'Meta 2025', escola: activeSchoolData.Meta_25, media: networkAverages.Meta_25 },
    ];
  }, [activeSchoolData, networkAverages]);

  const prioridadeMaxima = useMemo(() => {
    return allData.filter(d => d.IEE_25 < 6.50 || d.Variacao_24_25 < -0.5).sort((a, b) => a.IEE_25 - b.IEE_25);
  }, [allData]);

  const escolasMomentumNegativo = useMemo(() => {
    return allData.filter(d => d.Variacao_24_25 < -0.3).sort((a, b) => a.Variacao_24_25 - b.Variacao_24_25);
  }, [allData]);

  const top5Excelencia = useMemo(() => {
    return [...allData].sort((a, b) => b.IEE_25 - a.IEE_25).slice(0, 5);
  }, [allData]);

  const donutData = useMemo(() => {
    const FIXED_IQ = 7.10;
    const excelenciaPlena = allData.filter(d => d.Gap_Meta_25 >= 0 && d.IEE_25 >= FIXED_IQ).length;
    const metaIQAtingida = allData.filter(d => d.Gap_Meta_25 < 0 && d.IEE_25 >= FIXED_IQ).length;
    const metaIndividualAtingida = allData.filter(d => d.Gap_Meta_25 >= 0 && d.IEE_25 < FIXED_IQ).length;
    const prioridadeIntervencao = allData.filter(d => d.Gap_Meta_25 < 0 && d.IEE_25 < FIXED_IQ).length;
    
    return [
      { name: 'Excelência Plena (Meta + IQ)', value: excelenciaPlena, color: '#22c55e' },
      { name: 'Meta IQ Atingida', value: metaIQAtingida, color: '#3b82f6' },
      { name: 'Meta Individual Atingida', value: metaIndividualAtingida, color: '#eab308' },
      { name: 'Prioridade de Intervenção', value: prioridadeIntervencao, color: '#ef4444' }
    ];
  }, [allData]);

  const rankingEvolucao = useMemo(() => {
    return [...allData].map(d => ({
      ...d,
      DeltaPercent: ((d.IEE_25 - d.IEE_24) / d.IEE_24) * 100
    })).sort((a, b) => b.DeltaPercent - a.DeltaPercent);
  }, [allData]);

  const handleDownloadReport = async () => {
    if (!activeSchoolData) return;
    
    const d = activeSchoolData;
    const gap = d.Gap_Meta_25;
    const gapText = gap > 0 ? `+${gap.toFixed(2)}` : gap.toFixed(2);
    
    const statusIQ = d.IEE_25 >= 7.10 ? 'Atingido (Excelência)' : 'Não Atingido';
    const statusMeta = d.IEE_25 >= d.Meta_25 ? 'Atingida' : 'Não Atingida';
    
    const diferencaAnos = (d.IEE_25 - d.IEE_24).toFixed(2);
    const momentum = d.IEE_25 > d.IEE_24 
      ? `Crescimento de ${diferencaAnos} pontos` 
      : d.IEE_25 < d.IEE_24 
        ? `Regressão de ${Math.abs(Number(diferencaAnos)).toFixed(2)} pontos` 
        : 'Estabilidade (sem alteração de pontos)';
        
    let diagnostico = '';
    if (d.IEE_25 >= 7.10 && d.IEE_25 >= d.Meta_25) {
      diagnostico = 'Unidade com excelência plena e superação de metas.';
    } else if (d.IEE_25 >= d.Meta_25) {
      diagnostico = 'Unidade em trajetória de ascensão, cumprindo metas estabelecidas.';
    } else if (d.IEE_25 < d.IEE_24) {
      diagnostico = 'Unidade requer plano de intervenção prioritário devido à regressão.';
    } else {
      diagnostico = 'Unidade com crescimento, porém abaixo da meta estipulada.';
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    try {
      const brasaoBase64 = await getBase64ImageFromUrl('/brasao.png');
      doc.addImage(brasaoBase64, 'PNG', 14, 10, 15, 15);
    } catch (e) {
      console.error("Could not load brasao image for PDF", e);
    }

    try {
      const logoBase64 = await getBase64ImageFromUrl('/LOGO%20EMPRESA.png');
      doc.addImage(logoBase64, 'PNG', pageWidth - 29, 10, 15, 15);
    } catch (e) {
      console.error("Could not load logo image for PDF", e);
    }

    // Header Text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("RELATÓRIO ESTRATÉGICO DE DESEMPENHO ESCOLAR", pageWidth / 2, 35, { align: "center" });
    
    // Identification
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Identificação da Unidade: ${d.Escola}`, 14, 48);
    
    // Date
    doc.setFont("helvetica", "normal");
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR');
    doc.text(`Data/Hora de Emissão: ${dateStr} às ${timeStr}`, 14, 55);

    // Table
    autoTable(doc, {
      startY: 62,
      head: [['Métrica', 'Resultado']],
      body: [
        ['IEE 2024', d.IEE_24.toFixed(2)],
        ['IEE 2025', d.IEE_25.toFixed(2)],
        ['Meta 2025', d.Meta_25.toFixed(2)],
        ['GAP (Diferença para Meta)', gapText],
        ['Status IQ (7.10)', statusIQ],
        ['Status Meta', statusMeta],
        ['Análise de Momentum', momentum],
      ],
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59] }, // slate-800
      styles: { fontSize: 11, cellPadding: 5 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 80 },
        1: { cellWidth: 'auto' }
      }
    });

    let finalY = (doc as any).lastAutoTable.finalY || 120;

    // Capture Charts
    try {
      const historyChartEl = document.getElementById('pdf-history-chart');
      const radarChartEl = document.getElementById('pdf-radar-chart');
      
      if (historyChartEl && radarChartEl) {
        // We need to wait a tiny bit to ensure charts are rendered in the hidden div
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const historyImg = await toPng(historyChartEl, { pixelRatio: 4, backgroundColor: '#ffffff' });
        const radarImg = await toPng(radarChartEl, { pixelRatio: 4, backgroundColor: '#ffffff' });
        
        // Add images to PDF
        // Check if we need a new page
        if (finalY + 80 > doc.internal.pageSize.getHeight()) {
          doc.addPage();
          finalY = 20;
        } else {
          finalY += 10;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("Análise Visual de Desempenho", 14, finalY);
        
        // History Chart
        doc.addImage(historyImg, 'PNG', 14, finalY + 5, 85, 65);
        
        // Radar Chart
        doc.addImage(radarImg, 'PNG', 105, finalY + 5, 85, 65);
        
        finalY += 75;
      }
    } catch (e) {
      console.error("Error capturing charts for PDF", e);
    }
    
    // Parecer da Gestão
    // Check page break again
    if (finalY + 40 > doc.internal.pageSize.getHeight()) {
      doc.addPage();
      finalY = 20;
    } else {
      finalY += 10;
    }
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Parecer Pedagógico", 14, finalY);
    
    doc.setFont("helvetica", "normal");
    const splitText = doc.splitTextToSize(diagnostico, pageWidth - 28);
    doc.text(splitText, 14, finalY + 7);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(128);
    doc.text("Gerado pelo Sistema de Monitoramento SME Pindamonhangaba", pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: "center" });

    // Save
    doc.save(`Relatorio_${d.Escola.replace(/\s+/g, '_')}_2025.pdf`);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      <div style={{ backgroundColor: 'white', width: '100%', borderBottom: '1px solid #e2e8f0', marginBottom: '20px' }}>
        <div className="w-full px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between">
            <div className="flex items-center w-32">
                <img alt="Prefeitura Municipal de Pindamonhangaba" src="/brasao.png" style={{ height: '85px', width: 'auto', objectFit: 'contain' }} />
            </div>
            <div className="flex flex-col justify-center flex-1 px-4 text-left">
                <div className="inline-flex flex-col items-start">
                    <p style={{ fontFamily: 'sans-serif', fontSize: '14px', color: '#64748b', letterSpacing: '1px', margin: 0, fontWeight: 600 }}>PREFEITURA MUNICIPAL DE PINDAMONHANGABA</p>
                    <h1 style={{ fontFamily: 'sans-serif', fontSize: '28px', fontWeight: 'bold', color: '#1e293b', margin: 0, lineHeight: 1.2 }}>Secretaria Municipal de Educação</h1>
                    <p style={{ fontFamily: 'sans-serif', fontSize: '16px', color: '#475569', margin: 0, marginTop: '4px' }}>Dashboard de Intervenção Pedagógica — Ciclo Estratégico 2025</p>
                </div>
            </div>
            <div className="flex items-center justify-end w-32">
                <img alt="Logo PIPA/HCC" src="/LOGO%20EMPRESA.png" style={{ height: '55px', width: 'auto', objectFit: 'contain' }} />
            </div>
        </div>
      </div>
      
      <div className="flex flex-col md:flex-row flex-1">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-white border-r border-gray-200 flex-shrink-0 flex flex-col">
          <div className="p-4 flex-1 overflow-y-auto">
          <div className="mb-6">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Visão
            </label>
            <div className="space-y-2">
              <button
                onClick={() => setView('atual')}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  view === 'atual' 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <LayoutDashboard className="mr-3 h-4 w-4" />
                Visão Atual (2025)
              </button>
              <button
                onClick={() => setView('historico')}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  view === 'historico' 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <History className="mr-3 h-4 w-4" />
                Visão Histórica
              </button>
              <button
                onClick={() => setView('radar')}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  view === 'radar' 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <Target className="mr-3 h-4 w-4" />
                Radar de Competitividade
              </button>
              <button
                onClick={() => setView('excelencia')}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  view === 'excelencia' 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <Award className="mr-3 h-4 w-4" />
                Selo de Excelência
              </button>
              <button
                onClick={() => setView('estrategico')}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  view === 'estrategico' 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <PieChartIcon className="mr-3 h-4 w-4" />
                Visão Estratégica (BI)
              </button>
            </div>
          </div>

          {view === 'atual' && (
            <div className="mb-6">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Filtros
              </label>
              <div className="space-y-2">
                <button
                  onClick={() => setFilterRegressao(!filterRegressao)}
                  className={cn(
                    "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md border transition-colors",
                    filterRegressao 
                      ? "bg-orange-50 border-orange-200 text-orange-700" 
                      : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                  )}
                >
                  <Filter className="mr-3 h-4 w-4" />
                  Correção de Rota
                </button>
                <button
                  onClick={() => setFilterUrgente(!filterUrgente)}
                  className={cn(
                    "w-full flex items-center px-3 py-2 text-sm font-medium rounded-md border transition-colors",
                    filterUrgente 
                      ? "bg-red-50 border-red-200 text-red-700" 
                      : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                  )}
                >
                  <Filter className="mr-3 h-4 w-4" />
                  Não Atingiu Meta Antiga
                </button>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 px-1">
                * Correção de Rota: IEE 25 &lt; IEE 24.
              </p>
              <p className="text-[10px] text-gray-500 mt-1 px-1">
                * Não Atingiu Meta Antiga: IEE 25 &lt; Meta 24.
              </p>
            </div>
          )}

          {(view === 'historico' || view === 'radar') && (
            <div className="mt-6 border-t border-gray-200 pt-4">
              <h3 className="text-sm font-bold text-gray-900 mb-3">Dados da Turma</h3>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Turma Ativa
              </label>
              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-sm border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md border"
              >
                <option value="all">-- Selecione --</option>
                {allData.map(school => (
                  <option key={school.Escola} value={school.Escola}>
                    {school.Escola}
                  </option>
                ))}
              </select>
              
              {selectedSchool !== 'all' && (
                <button
                  onClick={handleDownloadReport}
                  className="mt-6 w-full flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-sm text-white bg-slate-800 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-colors"
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Relatório PDF
                </button>
              )}
            </div>
          )}
        </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          
          {/* Top Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
              <div className="p-5">
                <dt className="text-sm font-medium text-gray-500 truncate">Total de Escolas</dt>
                <dd className="mt-1 text-2xl font-semibold text-gray-900">{stats.total}</dd>
              </div>
            </div>
            <div className="bg-white shadow rounded-lg border border-yellow-100 relative overflow-visible">
              <div className="p-5">
                <dt className="text-sm font-medium text-gray-500 flex items-center group relative">
                  <span className="truncate">Selo de Excelência (IQ)</span>
                  <Info className="h-4 w-4 ml-1 text-gray-400 cursor-help flex-shrink-0" />
                  <div className="absolute top-full left-0 mt-2 hidden group-hover:block w-48 p-2 bg-gray-800 text-white text-xs rounded shadow-lg z-10 whitespace-normal">
                    Concedido às escolas que atingem o IQ Estadual de 7,10.
                  </div>
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-yellow-600 flex items-center">
                  <Award className="h-5 w-5 mr-2" />
                  {stats.escolasIQ.length} <span className="text-sm text-gray-400 ml-2 font-normal">({stats.taxaExcelencia}%)</span>
                </dd>
              </div>
            </div>
            <div className="bg-white shadow rounded-lg border border-red-100 relative overflow-visible">
              <div className="p-5">
                <dt className="text-sm font-medium text-gray-500 flex items-center group relative">
                  <span className="truncate">Não Atingiu Meta Antiga</span>
                  <Info className="h-4 w-4 ml-1 text-gray-400 cursor-help flex-shrink-0" />
                  <div className="absolute top-full left-0 mt-2 hidden group-hover:block w-48 p-2 bg-gray-800 text-white text-xs rounded shadow-lg z-10 whitespace-normal">
                    Escolas cujo IEE 2025 ficou abaixo da meta estabelecida para 2024.
                  </div>
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-red-600 flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  {stats.urgentes}
                </dd>
              </div>
            </div>
            <div className="bg-white shadow rounded-lg border border-orange-100 relative overflow-visible">
              <div className="p-5">
                <dt className="text-sm font-medium text-gray-500 flex items-center group relative">
                  <span className="truncate">Regressão Crítica</span>
                  <Info className="h-4 w-4 ml-1 text-gray-400 cursor-help flex-shrink-0" />
                  <div className="absolute top-full left-0 mt-2 hidden group-hover:block w-48 p-2 bg-gray-800 text-white text-xs rounded shadow-lg z-10 whitespace-normal">
                    Escolas que apresentaram queda no IEE em 2025 comparado a 2024.
                  </div>
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-orange-600 flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 transform rotate-180" />
                  {stats.regressaoCount}
                </dd>
              </div>
            </div>
            <div className="bg-white shadow rounded-lg border border-green-100 relative overflow-visible">
              <div className="p-5">
                <div className="flex justify-between items-start">
                  <dt className="text-sm font-medium text-gray-500 truncate">Atingiram Meta 2025</dt>
                  <div className="relative group">
                    <button className="text-gray-400 hover:text-gray-600 focus:outline-none">
                      <Info className="h-4 w-4" />
                    </button>
                    <div className="absolute z-50 hidden group-hover:block w-64 bg-white border border-gray-200 shadow-xl rounded-md p-3 right-0 top-full mt-2 max-h-64 overflow-y-auto">
                      <h4 className="text-xs font-bold text-gray-900 mb-2 uppercase tracking-wider border-b pb-1">Escolas que atingiram</h4>
                      <ul className="text-xs text-gray-700 space-y-1.5">
                        {stats.escolasAtingiramMeta.map(escola => (
                          <li key={escola.Escola} className="flex justify-between items-center">
                            <span className="truncate pr-2" title={escola.Escola}>{escola.Escola}</span>
                            <span className="font-semibold text-green-600">+{escola.Gap_Meta_25}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
                <dd className="mt-1 text-2xl font-semibold text-green-600 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  {stats.atingiramMeta}
                </dd>
              </div>
            </div>
          </div>

          {view === 'atual' && (
            <div className="space-y-8">
              {/* Bar Chart */}
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Ranking IEE 2025 vs Meta</h3>
                    <p className="mt-1 text-sm text-gray-500">Comparativo do índice atual com a meta estabelecida para 2025.</p>
                  </div>
                </div>
                <div className="p-4 h-[450px] overflow-x-auto">
                  <div className="min-w-[1000px] h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="Escola" 
                          angle={-45} 
                          textAnchor="end" 
                          interval={0} 
                          tick={{fontSize: 10}} 
                          height={140}
                        />
                        <YAxis domain={[0, 10]} tick={{fontSize: 12}} />
                        <Tooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const schoolData = payload[0].payload as SchoolData;
                              return (
                                <div className="bg-white p-3 border border-gray-200 shadow-md rounded-md">
                                  <p className="font-bold text-sm mb-2">{label}</p>
                                  <p className="text-xs text-gray-600">IEE 2025: <span className="font-semibold text-gray-900">{schoolData.IEE_25}</span></p>
                                  <p className="text-xs text-gray-600">Meta 2025: <span className="font-semibold text-gray-900">{schoolData.Meta_25}</span></p>
                                  <p className="text-xs text-gray-600 mt-1 pt-1 border-t border-gray-100">
                                    Gap Meta: <span className={cn("font-bold", schoolData.Gap_Meta_25 < 0 ? "text-red-600" : "text-green-600")}>{schoolData.Gap_Meta_25}</span>
                                  </p>
                                  {schoolData.Nao_Atingiu_Meta_Antiga && (
                                    <p className="text-xs text-red-600 font-bold mt-1 flex items-center">
                                      <AlertTriangle className="h-3 w-3 mr-1" /> Não Atingiu Meta Antiga
                                    </p>
                                  )}
                                  {schoolData.Regressao_Critica && (
                                    <p className="text-xs text-orange-600 font-bold mt-1 flex items-center">
                                      <TrendingUp className="h-3 w-3 mr-1 transform rotate-180" /> Regressão Crítica
                                    </p>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Legend wrapperStyle={{ paddingTop: '20px', paddingBottom: '20px' }} verticalAlign="top" />
                        <Bar dataKey="IEE_25" name="IEE 2025" radius={[4, 4, 0, 0]}>
                          {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.Nao_Atingiu_Meta_Antiga ? '#ef4444' : entry.Regressao_Critica ? '#f97316' : '#3b82f6'} />
                          ))}
                        </Bar>
                        <Bar dataKey="Meta_25" name="Meta 2025" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Scatter Plot */}
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Análise de Desempenho: Variação vs Gap</h3>
                  <p className="mt-1 text-sm text-gray-500">Quadrante inferior esquerdo indica escolas com queda no IEE e distantes da meta.</p>
                </div>
                <div className="p-4 h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" dataKey="Variacao_24_25" name="Variação 24-25" tickFormatter={(v) => v > 0 ? `+${v}` : v} />
                      <YAxis type="number" dataKey="Gap_Meta_25" name="Gap Meta 25" tickFormatter={(v) => v > 0 ? `+${v}` : v} />
                      <ZAxis type="category" dataKey="Escola" name="Escola" />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 border border-gray-200 shadow-md rounded-md">
                                <p className="font-bold text-sm mb-1">{data.Escola}</p>
                                <p className="text-xs text-gray-600">Variação 24-25: <span className={cn("font-semibold", data.Variacao_24_25 < 0 ? "text-red-600" : "text-green-600")}>{data.Variacao_24_25 > 0 ? '+' : ''}{data.Variacao_24_25}</span></p>
                                <p className="text-xs text-gray-600">Gap Meta 25: <span className={cn("font-semibold", data.Gap_Meta_25 < 0 ? "text-red-600" : "text-green-600")}>{data.Gap_Meta_25 > 0 ? '+' : ''}{data.Gap_Meta_25}</span></p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Scatter name="Escolas" data={data}>
                        {data.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.Gap_Meta_25 >= 0 ? '#22c55e' : entry.Gap_Meta_25 < -0.5 ? '#ef4444' : '#eab308'} />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Automated Insights */}
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-5">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <Info className="h-6 w-6 text-blue-600" aria-hidden="true" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">Insights Pedagógicos Automatizados</h3>
                    <div className="mt-2 text-sm text-blue-700">
                      <p className="mb-2">
                        Com base na análise de variação do IEE entre 2024 e 2025, as seguintes 5 escolas apresentam a maior queda de desempenho e necessitam de <strong>intervenção prioritária</strong>:
                      </p>
                      <ul className="list-disc pl-5 space-y-1">
                        {top5Prioritarias.map((escola, idx) => (
                          <li key={idx}>
                            <strong>{escola.Escola}</strong>: Queda de <span className="text-red-600 font-semibold">{Math.abs(escola.Variacao_24_25).toFixed(2)}</span> pontos (IEE 24: {escola.IEE_24} → IEE 25: {escola.IEE_25}).
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white shadow rounded-lg border border-gray-100 flex flex-col">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Detalhamento por Escola</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Escola</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">IEE 24</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">IEE 25</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Variação 24-25</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Meta 25</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Gap Meta</th>
                        <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {data.map((school, idx) => (
                        <tr key={school.Escola} className={cn(
                          school.Gap_Meta_25 >= 0 ? 'bg-green-50/30' : school.Gap_Meta_25 < -0.5 ? 'bg-red-50/30' : 'bg-white',
                          idx % 2 === 0 && school.Gap_Meta_25 > -0.5 && school.Gap_Meta_25 < 0 ? 'bg-gray-50' : ''
                        )}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 flex items-center">
                            {school.Nao_Atingiu_Meta_Antiga && <AlertTriangle className="h-4 w-4 text-red-500 mr-2" title="Não Atingiu Meta Antiga" />}
                            {school.Regressao_Critica && !school.Nao_Atingiu_Meta_Antiga && <TrendingUp className="h-4 w-4 text-orange-500 mr-2 transform rotate-180" title="Regressão Crítica" />}
                            {school.Escola}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{school.IEE_24}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-bold text-right">{school.IEE_25}</td>
                          <td className={cn("px-6 py-4 whitespace-nowrap text-sm font-semibold text-right", school.Variacao_24_25 < 0 ? "text-red-600" : "text-green-600")}>
                            {school.Variacao_24_25 > 0 ? '+' : ''}{school.Variacao_24_25}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{school.Meta_25}</td>
                          <td className={cn("px-6 py-4 whitespace-nowrap text-sm font-semibold text-right", school.Gap_Meta_25 < 0 ? "text-red-600" : "text-green-600")}>
                            {school.Gap_Meta_25 > 0 ? '+' : ''}{school.Gap_Meta_25}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            {school.Nao_Atingiu_Meta_Antiga ? (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                Meta Antiga Pendente
                              </span>
                            ) : school.Regressao_Critica ? (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-orange-100 text-orange-800">
                                Regressão
                              </span>
                            ) : school.Gap_Meta_25 >= 0 ? (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                Meta Atingida
                              </span>
                            ) : (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Atenção
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {view === 'historico' && (
            <div className="space-y-8">
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Trajetória Histórica (2024 - 2025)</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {selectedSchool === 'all' 
                      ? 'Selecione uma escola no menu lateral para visualizar sua trajetória.' 
                      : `Evolução do IEE e Metas para: ${selectedSchool}`}
                  </p>
                </div>
                
                <div className="p-4 h-[500px] flex items-center justify-center">
                  {selectedSchool === 'all' ? (
                    <div className="text-center text-gray-400">
                      <History className="h-12 w-12 mx-auto mb-3 opacity-20" />
                      <p>Nenhuma escola selecionada.</p>
                      <p className="text-sm mt-1">Use o filtro na barra lateral.</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={historyData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="year" />
                        <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="IEE" 
                          name="Índice (IEE)" 
                          stroke="#3b82f6" 
                          strokeWidth={3}
                          dot={{ r: 6 }}
                          activeDot={{ r: 8 }}
                          connectNulls
                        />
                        <Line 
                          type="monotone" 
                          dataKey="Meta" 
                          name="Meta" 
                          stroke="#94a3b8" 
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={{ r: 4 }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'radar' && (
            <div className="space-y-8">
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Radar de Competitividade</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {selectedSchool === 'all' 
                      ? 'Selecione uma escola no menu lateral para comparar com a média da rede.' 
                      : `Comparativo: ${selectedSchool} vs Média da Rede`}
                  </p>
                </div>
                
                <div className="p-4 h-[500px] flex items-center justify-center">
                  {selectedSchool === 'all' ? (
                    <div className="text-center text-gray-400">
                      <Target className="h-12 w-12 mx-auto mb-3 opacity-20" />
                      <p>Nenhuma escola selecionada.</p>
                      <p className="text-sm mt-1">Use o seletor na barra lateral.</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="metric" />
                        <PolarRadiusAxis angle={30} domain={[0, 10]} />
                        <Radar name={selectedSchool} dataKey="escola" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                        <Radar name="Média da Rede" dataKey="media" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.3} />
                        <Legend />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'excelencia' && (
            <div className="space-y-8">
              {/* Bar Chart */}
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Distribuição IEE 2025 vs IQ (7.10)</h3>
                    <p className="mt-1 text-sm text-gray-500">Visão geral da rede em relação ao Índice de Qualidade.</p>
                  </div>
                </div>
                <div className="p-4 h-[450px] overflow-x-auto">
                  <div className="min-w-[1000px] h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={allData.slice().sort((a, b) => b.IEE_25 - a.IEE_25)} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="Escola" angle={-45} textAnchor="end" interval={0} tick={{fontSize: 10}} height={140} />
                        <YAxis domain={[0, 10]} tick={{fontSize: 12}} />
                        <Tooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const schoolData = payload[0].payload as SchoolData;
                              return (
                                <div className="bg-white p-3 border border-gray-200 shadow-md rounded-md">
                                  <p className="font-bold text-sm mb-2">{label}</p>
                                  <p className="text-xs text-gray-600">IEE 2025: <span className="font-semibold text-gray-900">{schoolData.IEE_25}</span></p>
                                  {schoolData.Atingiu_IQ ? (
                                    <p className="text-xs text-yellow-600 font-bold mt-1 flex items-center">
                                      <Award className="h-3 w-3 mr-1" /> Selo de Excelência
                                    </p>
                                  ) : (
                                    <p className="text-xs text-gray-500 font-bold mt-1">
                                      Abaixo do IQ (7.10)
                                    </p>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <ReferenceLine y={7.1} stroke="#eab308" strokeDasharray="3 3" strokeWidth={2} label={{ position: 'top', value: 'IQ (7.10)', fill: '#eab308', fontSize: 12, fontWeight: 'bold' }} />
                        <Bar dataKey="IEE_25" name="IEE 2025" radius={[4, 4, 0, 0]}>
                          {allData.slice().sort((a, b) => b.IEE_25 - a.IEE_25).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.Atingiu_IQ ? '#eab308' : '#cbd5e1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Automated Insights */}
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-5">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <Info className="h-6 w-6 text-blue-600" aria-hidden="true" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">Análise Educacional: Meta Individual vs IQ Estadual</h3>
                    <div className="mt-2 text-sm text-blue-700 space-y-3">
                      <p>
                        <strong>Comparativo de Sucesso:</strong> <strong>{stats.atingiramMeta}</strong> escolas atingiram suas metas individuais para 2025, enquanto <strong>{stats.escolasIQ.length}</strong> escolas alcançaram o Índice de Qualidade (IQ) de 7.10.
                      </p>
                      {stats.escolasEmEsforco.length > 0 && (
                        <div>
                          <strong>Escolas em Esforço ({stats.escolasEmEsforco.length}):</strong> Bateram a meta individual, mas ainda buscam o IQ de 7.10.
                          <ul className="list-disc pl-5 mt-1 space-y-1">
                            {stats.escolasEmEsforco.map(esc => (
                              <li key={esc.Escola}>
                                <strong>{esc.Escola}</strong> (IEE: {esc.IEE_25} | Meta: {esc.Meta_25})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Lista de Honra */}
              <div className="bg-white shadow rounded-lg border border-gray-100 flex flex-col">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6 bg-gradient-to-r from-yellow-50 to-white rounded-t-lg">
                  <h3 className="text-lg leading-6 font-bold text-yellow-800 flex items-center">
                    <Award className="h-6 w-6 mr-2 text-yellow-500" /> Lista de Honra - Selo de Excelência (IEE ≥ 7.10)
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">Escolas que atingiram ou superaram o Índice de Qualidade em 2025.</p>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {stats.escolasIQ.map((esc, idx) => (
                    <div key={esc.Escola} className="border border-yellow-200 bg-yellow-50/30 rounded-lg p-4 flex items-center justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-center overflow-hidden pr-2">
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-yellow-100 border border-yellow-300 flex items-center justify-center text-yellow-700 font-bold text-sm">
                          {idx + 1}º
                        </div>
                        <div className="ml-3 truncate">
                          <p className="text-sm font-bold text-gray-900 truncate" title={esc.Escola}>{esc.Escola}</p>
                        </div>
                      </div>
                      <div className="text-lg font-black text-yellow-600 bg-yellow-100 px-2 py-1 rounded-md">
                        {esc.IEE_25}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {view === 'estrategico' && (
            <div className="space-y-8">
              {/* Executive Summary (Storytelling Dinâmico) */}
              <div className="bg-blue-50 border-l-4 border-blue-500 p-5 rounded-r-lg shadow-sm">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <Info className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-blue-800">Executive Summary</h3>
                    <div className="mt-2 text-sm text-blue-700 space-y-2">
                      <p>• <strong>{stats.taxaExcelencia}%</strong> da rede atingiu o Índice de Qualidade Estadual (7,10).</p>
                      <p>• A unidade com maior evolução positiva neste ciclo foi <strong>{rankingEvolucao[0]?.Escola}</strong>.</p>
                      <p>• Identificamos <strong>{escolasMomentumNegativo.length}</strong> unidades com momentum negativo que requerem plano de ação imediato.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Painel de Prioridade Máxima */}
                <div className="bg-red-50 shadow rounded-lg border border-red-100 flex flex-col">
                  <div className="px-4 py-5 border-b border-red-200 sm:px-6">
                    <h3 className="text-lg leading-6 font-bold text-red-800 flex items-center">
                      <AlertOctagon className="h-5 w-5 mr-2" />
                      Intervenção Pedagógica Prioritária
                    </h3>
                    <p className="mt-1 text-sm text-red-600">Escolas com IEE 2025 &lt; 6.50 ou queda &gt; 0.5 pts.</p>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto max-h-[400px] space-y-3">
                    {prioridadeMaxima.map(esc => (
                      <div key={esc.Escola} className="bg-white border border-red-200 rounded-md p-3 shadow-sm">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-gray-900 text-sm truncate pr-2" title={esc.Escola}>{esc.Escola}</h4>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 whitespace-nowrap">
                            IEE: {esc.IEE_25}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-gray-600 flex justify-between">
                          <span>Variação: <strong className="text-red-600">{esc.Variacao_24_25}</strong></span>
                          <span>Gap Meta: <strong className="text-red-600">{esc.Gap_Meta_25}</strong></span>
                        </div>
                      </div>
                    ))}
                    {prioridadeMaxima.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-4">Nenhuma escola nesta condição.</p>
                    )}
                  </div>
                </div>

                {/* Indicador de Momentum (Alerta de Declínio) */}
                <div className="bg-orange-50 shadow rounded-lg border border-orange-100 flex flex-col">
                  <div className="px-4 py-5 border-b border-orange-200 sm:px-6">
                    <h3 className="text-lg leading-6 font-bold text-orange-800 flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2 transform rotate-180" />
                      Atenção ao Momentum
                    </h3>
                    <p className="mt-1 text-sm text-orange-600">Declínio Crítico: Queda &gt; 0.3 pts.</p>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto max-h-[400px] space-y-3">
                    {escolasMomentumNegativo.map(esc => (
                      <div key={esc.Escola} className="bg-white border border-orange-200 rounded-md p-3 shadow-sm">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-gray-900 text-sm truncate pr-2" title={esc.Escola}>{esc.Escola}</h4>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 whitespace-nowrap">
                            Queda: {esc.Variacao_24_25}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-gray-600 flex justify-between">
                          <span>IEE 24: <strong>{esc.IEE_24}</strong></span>
                          <span>IEE 25: <strong>{esc.IEE_25}</strong></span>
                        </div>
                      </div>
                    ))}
                    {escolasMomentumNegativo.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-4">Nenhuma escola nesta condição.</p>
                    )}
                  </div>
                </div>

                {/* Mural de Excelência */}
                <div className="bg-yellow-50 shadow rounded-lg border border-yellow-100 flex flex-col">
                  <div className="px-4 py-5 border-b border-yellow-200 sm:px-6">
                    <h3 className="text-lg leading-6 font-bold text-yellow-800 flex items-center">
                      <Trophy className="h-5 w-5 mr-2" />
                      Mural de Excelência
                    </h3>
                    <p className="mt-1 text-sm text-yellow-600">Top 5 maiores resultados da rede.</p>
                  </div>
                  <div className="p-4 flex-1 space-y-3">
                    {top5Excelencia.map((esc, idx) => (
                      <div key={esc.Escola} className="bg-white border border-yellow-200 rounded-md p-3 shadow-sm flex items-center">
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-yellow-100 border border-yellow-300 flex items-center justify-center text-yellow-700 font-bold text-sm mr-3">
                          {idx + 1}º
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 text-sm truncate" title={esc.Escola}>{esc.Escola}</h4>
                          <div className="text-xs text-gray-500 mt-0.5">
                            <span className="inline-flex items-center text-yellow-600 font-medium">
                              <Award className="h-3 w-3 mr-1" /> Destaque de Rede
                            </span>
                          </div>
                        </div>
                        <div className="text-lg font-black text-yellow-600 bg-yellow-50 px-2 py-1 rounded ml-2">
                          {esc.IEE_25}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Status de Cumprimento de Metas */}
                <div className="bg-white shadow rounded-lg border border-gray-100">
                  <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Status de Cumprimento de Metas (Ciclo 2025)</h3>
                    <p className="mt-1 text-sm text-gray-500">Distribuição da rede em relação à Meta Municipal e ao IQ Estadual (7,10).</p>
                  </div>
                  <div className="p-4 h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {donutData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [`${value} escolas (${((value/allData.length)*100).toFixed(1)}%)`, 'Quantidade']}
                        />
                        <Legend layout="vertical" verticalAlign="middle" align="right" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Ranking de Evolução */}
                <div className="bg-white shadow rounded-lg border border-gray-100 flex flex-col">
                  <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Ranking de Evolução (Delta %)</h3>
                    <p className="mt-1 text-sm text-gray-500">Escolas que mais cresceram percentualmente (2024 vs 2025).</p>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto max-h-[300px]">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Escola</th>
                          <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">IEE 24</th>
                          <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">IEE 25</th>
                          <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Crescimento</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {rankingEvolucao.map((esc, idx) => (
                          <tr key={esc.Escola} className={idx < 5 ? 'bg-green-50/30' : ''}>
                            <td className="px-3 py-2 whitespace-nowrap text-xs font-medium text-gray-900 truncate max-w-[150px]" title={esc.Escola}>{esc.Escola}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-500 text-right">{esc.IEE_24}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900 font-bold text-right">{esc.IEE_25}</td>
                            <td className={cn("px-3 py-2 whitespace-nowrap text-xs font-bold text-right", esc.DeltaPercent >= 0 ? "text-green-600" : "text-red-600")}>
                              {esc.DeltaPercent > 0 ? '+' : ''}{esc.DeltaPercent.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Análise de Consistência (Quadrante de Gartner) */}
              <div className="bg-white shadow rounded-lg border border-gray-100">
                <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Análise de Consistência (Quadrantes)</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Eixo X: IEE 2024 | Eixo Y: IEE 2025. Linhas divisórias representam a média da rede em cada ano.
                  </p>
                </div>
                <div className="p-4 h-[500px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        type="number" 
                        dataKey="IEE_24" 
                        name="IEE 2024" 
                        domain={['dataMin - 0.2', 'dataMax + 0.2']} 
                        label={{ value: 'IEE 2024', position: 'insideBottom', offset: -10 }}
                      />
                      <YAxis 
                        type="number" 
                        dataKey="IEE_25" 
                        name="IEE 2025" 
                        domain={['dataMin - 0.2', 'dataMax + 0.2']}
                        label={{ value: 'IEE 2025', angle: -90, position: 'insideLeft' }}
                      />
                      <ZAxis type="category" dataKey="Escola" name="Escola" />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            let quadrante = "";
                            if (data.IEE_24 >= networkAverages.IEE_24 && data.IEE_25 >= networkAverages.IEE_25) quadrante = "Consistente (Alto Desempenho)";
                            else if (data.IEE_24 < networkAverages.IEE_24 && data.IEE_25 >= networkAverages.IEE_25) quadrante = "Em Ascensão";
                            else if (data.IEE_24 >= networkAverages.IEE_24 && data.IEE_25 < networkAverages.IEE_25) quadrante = "Em Declínio (Risco)";
                            else quadrante = "Crítica (Baixo Desempenho)";

                            return (
                              <div className="bg-white p-3 border border-gray-200 shadow-md rounded-md">
                                <p className="font-bold text-sm mb-1">{data.Escola}</p>
                                <p className="text-xs text-gray-600">IEE 2024: <span className="font-semibold">{data.IEE_24}</span></p>
                                <p className="text-xs text-gray-600">IEE 2025: <span className="font-semibold">{data.IEE_25}</span></p>
                                <p className="text-xs font-bold mt-2 text-blue-700">{quadrante}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <ReferenceLine x={networkAverages.IEE_24} stroke="#94a3b8" strokeDasharray="3 3" label={{ position: 'top', value: 'Média 24', fill: '#94a3b8', fontSize: 10 }} />
                      <ReferenceLine y={networkAverages.IEE_25} stroke="#94a3b8" strokeDasharray="3 3" label={{ position: 'right', value: 'Média 25', fill: '#94a3b8', fontSize: 10 }} />
                      <Scatter name="Escolas" data={allData}>
                        {allData.map((entry, index) => {
                          let color = '#94a3b8'; // default
                          if (entry.IEE_24 >= networkAverages.IEE_24 && entry.IEE_25 >= networkAverages.IEE_25) color = '#22c55e'; // Consistente
                          else if (entry.IEE_24 < networkAverages.IEE_24 && entry.IEE_25 >= networkAverages.IEE_25) color = '#3b82f6'; // Ascensão
                          else if (entry.IEE_24 >= networkAverages.IEE_24 && entry.IEE_25 < networkAverages.IEE_25) color = '#f97316'; // Declínio
                          else color = '#ef4444'; // Crítica
                          return <Cell key={`cell-${index}`} fill={color} />;
                        })}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

        </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
        <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 items-center">
          <div className="hidden md:block"></div>
          <div className="text-center">
            <p className="text-xs tracking-wide text-slate-500 leading-relaxed mx-auto">
              <span className="font-bold text-slate-700 whitespace-nowrap">PIPA Voice AI: Tecnologia a serviço da equidade e da redução de desigualdades na alfabetização.</span>
              <span className="block mt-1 font-light text-slate-500">Desenvolvido por HENRIQUE MORAIS © 2026 - vPlus</span>
            </p>
          </div>
          <div className="flex items-center justify-center md:justify-end">
            <img alt="Logo Empresa" className="h-10 w-auto opacity-90 hover:opacity-100 transition-opacity drop-shadow-[0_0_6px_rgba(59,130,246,0.3)]" src="/LOGO%20EMPRESA.png" />
          </div>
        </div>
      </footer>

      {/* Hidden container for PDF generation */}
      {activeSchoolData && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '800px', display: 'flex', backgroundColor: 'white', zIndex: -1000, opacity: 0, pointerEvents: 'none' }}>
          <div id="pdf-history-chart" style={{ width: '400px', height: '300px', padding: '20px', backgroundColor: 'white' }}>
            <h3 style={{ textAlign: 'center', fontFamily: 'sans-serif', fontSize: '16px', marginBottom: '10px', color: '#1e293b', fontWeight: 'bold' }}>Trajetória Histórica (2024 - 2025)</h3>
            <LineChart width={360} height={230} data={historyData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" />
              <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} />
              <Legend />
              <Line 
                isAnimationActive={false}
                type="monotone" 
                dataKey="IEE" 
                name="IEE"
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ r: 6, strokeWidth: 2 }}
                activeDot={{ r: 8 }}
              />
              <Line 
                isAnimationActive={false}
                type="monotone" 
                dataKey="Meta" 
                name="Meta"
                stroke="#94a3b8" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 4 }}
                connectNulls
              />
            </LineChart>
          </div>
          <div id="pdf-radar-chart" style={{ width: '400px', height: '300px', padding: '20px', backgroundColor: 'white' }}>
            <h3 style={{ textAlign: 'center', fontFamily: 'sans-serif', fontSize: '16px', marginBottom: '10px', color: '#1e293b', fontWeight: 'bold' }}>Radar de Competitividade</h3>
            <RadarChart width={360} height={230} cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="metric" />
              <PolarRadiusAxis angle={30} domain={[0, 10]} />
              <Radar isAnimationActive={false} name={selectedSchool} dataKey="escola" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
              <Radar isAnimationActive={false} name="Média da Rede" dataKey="media" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.3} />
              <Legend />
            </RadarChart>
          </div>
        </div>
      )}
    </div>
  );
}

