// Language A: literature guide, first assessment 2021
const literature = `
# 1 Areas of exploration
- 1.1 Readers, writers and texts
- 1.2 Time and space
- 1.3 Intertextuality: connecting texts
# 2 Assessment
- 2.1 Paper 1: Guided literary analysis
- 2.2 Paper 2: Comparative essay
- 2.3 Individual oral
- 2.4 HL essay [HL]`;

// Language A: language and literature guide, first assessment 2026 (updated November 2025).
// Areas keep the codes 1.1-1.3 so revision ticked off under the 2021 outline carries over.
const langLit = `
# 1 Areas of exploration
- 1.1 Readers, writers and texts
- 1.2 Time and space
- 1.3 Intertextuality: connecting texts
# C Concepts
- C.1 Identity
- C.2 Culture
- C.3 Creativity
- C.4 Communication
- C.5 Perspective
- C.6 Transformation
- C.7 Representation
# P1 Paper 1: Guided textual analysis
- P1.a Analysing one of two unseen non-literary passages (1 h 15 min) [SL]
- P1.b Analysing both unseen non-literary passages (2 h 15 min) [HL]
- P1.c Non-literary text types
# P2 Paper 2: Comparative essay
- P2.1 Literary work 1
- P2.2 Literary work 2
- P2.3 Literary work 3
- P2.4 Literary work 4
- P2.5 Literary work 5 [HL]
- P2.6 Literary work 6 [HL]
- P2.7 Comparative essay practice
# IO Individual oral: global issue fields of inquiry
- IO.1 Culture, identity and community
- IO.2 Beliefs, values and education
- IO.3 Politics, power and justice
- IO.4 Art, creativity and the imagination
- IO.5 Science, technology and the environment
# HL HL essay [HL]
- HL.1 Line of inquiry on a work or non-literary body of work (1,200-1,500 words) [HL]`;

// Language B guide, first assessment 2020. Each language gets the outline in that
// language. Codes match the original English outline so saved progress carries over.
// Wording from the official French edition (Guide de langue B, mis à jour août 2021).
const languageBFrench = `
# 1 Identités
- 1.1 Styles de vie
- 1.2 Santé et bien-être
- 1.3 Convictions et valeurs
- 1.4 Sous-cultures
- 1.5 Langue et identité
# 2 Expériences
- 2.1 Activités de loisirs
- 2.2 Vacances et voyages
- 2.3 Récits de vie
- 2.4 Rites de passage
- 2.5 Coutumes et traditions
- 2.6 Migration
# 3 Ingéniosité humaine
- 3.1 Divertissements
- 3.2 Expressions artistiques
- 3.3 Communications et médias
- 3.4 Technologie
- 3.5 Innovation scientifique
# 4 Organisation sociale
- 4.1 Relations sociales
- 4.2 Communauté
- 4.3 Engagement social
- 4.4 Éducation
- 4.5 Monde du travail
- 4.6 Ordre public
# 5 Partage de la planète
- 5.1 Environnement
- 5.2 Droits de l’homme
- 5.3 Paix et conflits
- 5.4 Égalité
- 5.5 Mondialisation
- 5.6 Éthique
- 5.7 Environnements urbains et ruraux
# 6 Compétences d’évaluation
- 6.1 Épreuve 1 : expression écrite
- 6.2 Épreuve 2 : compréhension orale
- 6.3 Épreuve 2 : compréhension écrite
- 6.4 Examen oral individuel
# 7 Œuvres littéraires [HL]
- 7.1 Œuvre littéraire 1 [HL]
- 7.2 Œuvre littéraire 2 [HL]`;

// The IB publishes no Hindi edition; this is a translation of the English outline.
const languageBHindi = `
# 1 पहचान
- 1.1 जीवन शैली
- 1.2 स्वास्थ्य और कल्याण
- 1.3 आस्थाएँ और मूल्य
- 1.4 उपसंस्कृतियाँ
- 1.5 भाषा और पहचान
# 2 अनुभव
- 2.1 अवकाश की गतिविधियाँ
- 2.2 छुट्टियाँ और यात्रा
- 2.3 जीवन गाथाएँ
- 2.4 जीवन के संस्कार
- 2.5 रीति-रिवाज और परंपराएँ
- 2.6 प्रवासन
# 3 मानवीय प्रतिभा
- 3.1 मनोरंजन
- 3.2 कलात्मक अभिव्यक्तियाँ
- 3.3 संचार और मीडिया
- 3.4 प्रौद्योगिकी
- 3.5 वैज्ञानिक नवाचार
# 4 सामाजिक संगठन
- 4.1 सामाजिक संबंध
- 4.2 समुदाय
- 4.3 सामाजिक भागीदारी
- 4.4 शिक्षा
- 4.5 कामकाजी दुनिया
- 4.6 कानून और व्यवस्था
# 5 धरती की साझेदारी
- 5.1 पर्यावरण
- 5.2 मानवाधिकार
- 5.3 शांति और संघर्ष
- 5.4 समानता
- 5.5 वैश्वीकरण
- 5.6 नैतिकता
- 5.7 शहरी और ग्रामीण परिवेश
# 6 मूल्यांकन कौशल
- 6.1 प्रश्नपत्र 1: लेखन
- 6.2 प्रश्नपत्र 2: श्रवण बोध
- 6.3 प्रश्नपत्र 2: पठन बोध
- 6.4 व्यक्तिगत मौखिक परीक्षा
# 7 साहित्यिक कृतियाँ [HL]
- 7.1 साहित्यिक कृति 1 [HL]
- 7.2 साहित्यिक कृति 2 [HL]`;

// Wording from the official Chinese edition (语言B指南, 2020年首次评估, translated from the February 2018 English guide).
const languageBChinese = `
# 1 身份认同
- 1.1 生活方式
- 1.2 健康和幸福
- 1.3 信念和价值观
- 1.4 次文化
- 1.5 语言与身份认同
# 2 体验
- 2.1 休闲活动
- 2.2 假日和旅行
- 2.3 生活故事
- 2.4 生活礼仪
- 2.5 风俗与传统
- 2.6 迁移
# 3 人类发明创造
- 3.1 娱乐
- 3.2 各种艺术表现形式
- 3.3 交流与媒体
- 3.4 技术
- 3.5 科学创新
# 4 社会组织
- 4.1 社会关系
- 4.2 社区/群体
- 4.3 社会参与
- 4.4 教育
- 4.5 职场
- 4.6 法律与秩序
# 5 共享地球
- 5.1 环境
- 5.2 人权
- 5.3 和平与冲突
- 5.4 平等
- 5.5 全球化
- 5.6 伦理
- 5.7 城市环境与乡村环境
# 6 评估技能
- 6.1 试卷1：写作
- 6.2 试卷2：聆听
- 6.3 试卷2：阅读
- 6.4 个人口头活动评估
# 7 文学作品 [HL]
- 7.1 文学作品1 [HL]
- 7.2 文学作品2 [HL]`;

// Language ab initio guide, first assessment 2020: five themes, four prescribed topics each.
// Wording from the official Spanish edition (Guía de Lengua ab initio, actualizada mayo 2019).
const abInitioSpanish = `
# A Identidades
- A.1 Atributos personales
- A.2 Relaciones personales
- A.3 Comida y bebida
- A.4 Bienestar físico
# B Experiencias
- B.1 Rutina diaria
- B.2 Ocio
- B.3 Vacaciones
- B.4 Festivales y celebraciones
# C Ingenio humano
- C.1 Transporte
- C.2 Entretenimiento
- C.3 Medios de comunicación
- C.4 Tecnología
# D Organización social
- D.1 Mi barrio
- D.2 Educación
- D.3 Lugar de trabajo
- D.4 Cuestiones sociales
# E Cómo compartimos el planeta
- E.1 Clima
- E.2 Geografía física
- E.3 Medio ambiente
- E.4 Cuestiones globales
# F Destrezas de evaluación
- F.1 Prueba 1: expresión escrita
- F.2 Prueba 2: comprensión auditiva
- F.3 Prueba 2: comprensión de lectura
- F.4 Evaluación oral individual`;

// Same prescribed topics. Themes and assessment use the French Language B guide's terms;
// topic names are translated (no French ab initio guide on hand to check them against).
const abInitioFrench = `
# A Identités
- A.1 Attributs personnels
- A.2 Relations personnelles
- A.3 Nourriture et boissons
- A.4 Bien-être physique
# B Expériences
- B.1 Routine quotidienne
- B.2 Loisirs
- B.3 Vacances
- B.4 Fêtes et célébrations
# C Ingéniosité humaine
- C.1 Transports
- C.2 Divertissements
- C.3 Médias
- C.4 Technologie
# D Organisation sociale
- D.1 Mon quartier
- D.2 Éducation
- D.3 Lieu de travail
- D.4 Problèmes sociaux
# E Partage de la planète
- E.1 Climat
- E.2 Géographie physique
- E.3 Environnement
- E.4 Problèmes mondiaux
# F Compétences d’évaluation
- F.1 Épreuve 1 : expression écrite
- F.2 Épreuve 2 : compréhension orale
- F.3 Épreuve 2 : compréhension écrite
- F.4 Examen oral individuel`;

export const languages: Record<string, string> = {
  "english-a-langlit": langLit,
  "english-a-lit": literature,
  "french-b": languageBFrench,
  "hindi-b": languageBHindi,
  "chinese-b": languageBChinese,
  "spanish-ab": abInitioSpanish,
  "french-ab": abInitioFrench,
};
