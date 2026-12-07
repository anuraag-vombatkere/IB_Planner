/**
 * Syllabus outlines. "# " starts a topic and "- " is a subtopic.
 *   [HL] / [SL]  only for students at that level
 *   [+HL]        for everyone, plus a separate HL extension line
 * A leading code such as "A.1" becomes the stable id of that line.
 */
export const sciences: Record<string, string> = {
  // Physics guide, first assessment 2025
  physics: `
# A Space, time and motion
- A.1 Kinematics
- A.2 Forces and momentum
- A.3 Work, energy and power
- A.4 Rigid body mechanics [HL]
- A.5 Galilean and special relativity [HL]
# B The particulate nature of matter
- B.1 Thermal energy transfers
- B.2 Greenhouse effect
- B.3 Gas laws
- B.4 Thermodynamics [HL]
- B.5 Current and circuits
# C Wave behaviour
- C.1 Simple harmonic motion [+HL]
- C.2 Wave model
- C.3 Wave phenomena [+HL]
- C.4 Standing waves and resonance
- C.5 Doppler effect [+HL]
# D Fields
- D.1 Gravitational fields [+HL]
- D.2 Electric and magnetic fields [+HL]
- D.3 Motion in electromagnetic fields
- D.4 Induction [HL]
# E Nuclear and quantum physics
- E.1 Structure of the atom [+HL]
- E.2 Quantum physics [HL]
- E.3 Radioactive decay [+HL]
- E.4 Fission
- E.5 Fusion and stars`,
  // Chemistry guide, first assessment 2025
  chemistry: `
# S1 Models of the particulate nature of matter
- S1.1 Introduction to the particulate nature of matter
- S1.2 The nuclear atom [+HL]
- S1.3 Electron configurations [+HL]
- S1.4 Counting particles by mass: The mole
- S1.5 Ideal gases
# S2 Models of bonding and structure
- S2.1 The ionic model
- S2.2 The covalent model [+HL]
- S2.3 The metallic model [+HL]
- S2.4 From models to materials [+HL]
# S3 Classification of matter
- S3.1 The periodic table: Classification of elements [+HL]
- S3.2 Functional groups: Classification of organic compounds [+HL]
# R1 What drives chemical reactions?
- R1.1 Measuring enthalpy changes
- R1.2 Energy cycles in reactions [+HL]
- R1.3 Energy from fuels
- R1.4 Entropy and spontaneity [HL]
# R2 How much, how fast and how far?
- R2.1 How much? The amount of chemical change
- R2.2 How fast? The rate of chemical change [+HL]
- R2.3 How far? The extent of chemical change [+HL]
# R3 What are the mechanisms of chemical change?
- R3.1 Proton transfer reactions [+HL]
- R3.2 Electron transfer reactions [+HL]
- R3.3 Electron sharing reactions
- R3.4 Electron-pair sharing reactions [+HL]`,
  // Biology guide, first assessment 2025
  biology: `
# A Unity and diversity
- A1.1 Water [+HL]
- A1.2 Nucleic acids [+HL]
- A2.1 Origins of cells [HL]
- A2.2 Cell structure [+HL]
- A2.3 Viruses [HL]
- A3.1 Diversity of organisms [+HL]
- A3.2 Classification and cladistics [HL]
- A4.1 Evolution and speciation [+HL]
- A4.2 Conservation of biodiversity
# B Form and function
- B1.1 Carbohydrates and lipids
- B1.2 Proteins [+HL]
- B2.1 Membranes and membrane transport [+HL]
- B2.2 Organelles and compartmentalization [+HL]
- B2.3 Cell specialization [+HL]
- B3.1 Gas exchange [+HL]
- B3.2 Transport [+HL]
- B3.3 Muscle and motility [HL]
- B4.1 Adaptation to environment
- B4.2 Ecological niches
# C Interaction and interdependence
- C1.1 Enzymes and metabolism [+HL]
- C1.2 Cell respiration [+HL]
- C1.3 Photosynthesis [+HL]
- C2.1 Chemical signalling [HL]
- C2.2 Neural signalling [+HL]
- C3.1 Integration of body systems [+HL]
- C3.2 Defence against disease
- C4.1 Populations and communities
- C4.2 Transfers of energy and matter
# D Continuity and change
- D1.1 DNA replication [+HL]
- D1.2 Protein synthesis [+HL]
- D1.3 Mutation and gene editing [+HL]
- D2.1 Cell and nuclear division [+HL]
- D2.2 Gene expression [HL]
- D2.3 Water potential [+HL]
- D3.1 Reproduction [+HL]
- D3.2 Inheritance [+HL]
- D3.3 Homeostasis [+HL]
- D4.1 Natural selection [+HL]
- D4.2 Stability and change [+HL]
- D4.3 Climate change [+HL]`,
  // Design technology guide, first assessment 2027
  "design-technology": `
# A Design in theory
- A1.1 Ergonomics
- A2.1 User-centred research methods
- A2.2 Prototyping techniques
- A3.1 Material classification and properties
- A3.2 Introduction to structural systems [HL]
- A3.3 Introduction to mechanical systems [HL]
- A3.4 Introduction to electronic systems [HL]
- A4.1 Manufacturing techniques [HL]
# B Design in practice
- B1.1 User-centred design
- B2.1 The design process
- B2.2 Modelling and prototyping
- B3.1 Material selection
- B3.2 Structural systems application and selection [HL]
- B3.3 Mechanical systems application and selection [HL]
- B3.4 Electronic systems application and selection [HL]
- B4.1 Production systems [HL]
# C Design in context
- C1.1 Responsibility of the designer
- C1.2 Inclusive design
- C1.3 Beyond usability [HL]
- C2.1 Design for sustainability
- C2.2 Design for a circular economy
- C3.1 Product analysis and evaluation
- C3.2 Life-cycle analysis [HL]
- C4.1 Design for manufacture strategies [HL]`,
  // ESS guide, first assessment 2026
  ess: `
# 1 Foundation
- 1.1 Perspectives
- 1.2 Systems
- 1.3 Sustainability
# 2 Ecology
- 2.1 Individuals, populations, communities, and ecosystems [+HL]
- 2.2 Energy and biomass in ecosystems [+HL]
- 2.3 Biogeochemical cycles [+HL]
- 2.4 Climate and biomes [+HL]
- 2.5 Zonation, succession and change in ecosystems [+HL]
# 3 Biodiversity and conservation
- 3.1 Biodiversity and evolution [+HL]
- 3.2 Human impact on biodiversity [+HL]
- 3.3 Conservation and regeneration [+HL]
# 4 Water
- 4.1 Water systems [+HL]
- 4.2 Water access, use and security [+HL]
- 4.3 Aquatic food production systems [+HL]
- 4.4 Water pollution [+HL]
# 5 Land
- 5.1 Soil [+HL]
- 5.2 Agriculture and food [+HL]
# 6 Atmosphere and climate change
- 6.1 Introduction to the atmosphere [+HL]
- 6.2 Climate change: causes and impacts [+HL]
- 6.3 Climate change: mitigation and adaptation [+HL]
- 6.4 Stratospheric ozone [+HL]
# 7 Natural resources
- 7.1 Natural resources: uses and management [+HL]
- 7.2 Energy sources: uses and management [+HL]
- 7.3 Solid waste
# 8 Human populations and urban systems
- 8.1 Human populations [+HL]
- 8.2 Urban systems and urban planning [+HL]
- 8.3 Urban air pollution [+HL]
# HL Higher level lenses [HL]
- HL.a Environmental law [HL]
- HL.b Environmental economics [HL]
- HL.c Environmental ethics [HL]`,
  // Computer science guide, first assessment 2027
  "computer-science": `
# A1 Computer fundamentals
- A1.1 Computer hardware and operation
- A1.2 Data representation and computer logic
- A1.3 Operating systems and control systems
- A1.4 Translation [HL]
# A2 Networks
- A2.1 Network fundamentals
- A2.2 Network architecture
- A2.3 Data transmissions
- A2.4 Network security
# A3 Databases
- A3.1 Database fundamentals
- A3.2 Database design
- A3.3 Database programming
- A3.4 Alternative databases and data warehouses [HL]
# A4 Machine learning
- A4.1 Machine learning fundamentals
- A4.2 Data preprocessing [HL]
- A4.3 Machine learning approaches [HL]
- A4.4 Ethical considerations
# B1 Computational thinking
- B1.1 Approaches to computational thinking
# B2 Programming
- B2.1 Programming fundamentals
- B2.2 Data structures
- B2.3 Programming constructs
- B2.4 Programming algorithms
- B2.5 File processing
# B3 Object-oriented programming
- B3.1 Fundamentals of OOP for a single class
- B3.2 Fundamentals of OOP for multiple classes [HL]
# B4 Abstract data types [HL]
- B4.1 Fundamentals of ADTs [HL]
# CS Case study
- CS.1 Pre-seen case study
- CS.2 Challenge questions [HL]`,
};
