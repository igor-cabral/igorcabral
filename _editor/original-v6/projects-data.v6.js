/* ============================================================
   PROJETOS / CASES — gerado automaticamente pelo editor.
   Para mudar, use o editor (ABRIR-EDITOR). Não precisa editar aqui.
   ============================================================ */
const PROJECTS = [
  {
    "slug": "corte-barbearia",
    "name": "CORTE.",
    "category": "Site institucional",
    "segment": "Barbearia",
    "year": "2026",
    "status": "Projeto conceitual",
    "featured": true,
    "description": "Uma presença digital direta para uma barbearia contemporânea, com foco em serviços, localização e agendamento.",
    "cover": "/public/images/projects/barbearia-conceito.svg",
    "images": [
      {
        "src": "/public/images/projects/barbearia-conceito.svg",
        "alt": "Conceito visual do site CORTE. para barbearia"
      }
    ],
    "context": "Projeto conceitual criado para demonstrar como uma barbearia pode transformar identidade, serviços e agendamento em uma experiência digital própria.",
    "challenge": "O negócio precisa ser encontrado rapidamente e deixar claro o que oferece, onde está e como marcar um horário.",
    "solution": "Uma interface editorial, com hierarquia forte, informações essenciais e caminhos curtos para o agendamento pelo WhatsApp.",
    "delivery": [
      "Design de interface",
      "Site responsivo",
      "Integração com WhatsApp",
      "SEO básico"
    ],
    "technologies": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "externalUrl": ""
  },
  {
    "slug": "mesa-restaurante",
    "name": "mesa.",
    "category": "Site institucional",
    "segment": "Restaurante",
    "year": "2026",
    "status": "Projeto conceitual",
    "featured": true,
    "description": "Um site enxuto para apresentar atmosfera, cardápio, localização e caminhos para reserva.",
    "cover": "/public/images/projects/restaurante-conceito.svg",
    "images": [
      {
        "src": "/public/images/projects/restaurante-conceito.svg",
        "alt": "Conceito visual do site mesa. para restaurante"
      }
    ],
    "context": "Projeto conceitual para um restaurante que quer transmitir atmosfera e qualidade antes mesmo da primeira visita.",
    "challenge": "O cliente precisa decidir rápido se o lugar combina com ele, o que é servido e como fazer uma reserva.",
    "solution": "Uma narrativa visual com tipografia forte, fotografia e informação organizada para transformar curiosidade em visita.",
    "delivery": [
      "Direção visual",
      "Site responsivo",
      "Apresentação de cardápio",
      "Contato e localização"
    ],
    "technologies": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "externalUrl": ""
  },
  {
    "slug": "servico-local",
    "name": "SEU SERVIÇO.",
    "category": "Landing page",
    "segment": "Serviço local",
    "year": "2026",
    "status": "Projeto conceitual",
    "featured": true,
    "description": "Uma landing page pensada para negócios locais que precisam ser encontrados e gerar contato.",
    "cover": "/public/images/projects/servico-conceito.svg",
    "images": [
      {
        "src": "/public/images/projects/servico-conceito.svg",
        "alt": "Conceito de landing page para serviço local"
      }
    ],
    "context": "Projeto conceitual para um prestador de serviço que depende de buscas locais e contato rápido.",
    "challenge": "Sem uma presença própria, o cliente precisa procurar informações espalhadas em redes sociais e mensagens.",
    "solution": "Uma página objetiva, com proposta clara, prova visual, descrição do serviço e contato em uma única experiência.",
    "delivery": [
      "Landing page",
      "Responsividade",
      "CTA para WhatsApp",
      "SEO básico"
    ],
    "technologies": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "externalUrl": ""
  }
];

function getProjectBySlug(slug){
  return PROJECTS.find(project => project.slug === slug);
}

function projectUrl(project){
  return `/projetos/projeto.html?slug=${encodeURIComponent(project.slug)}`;
}
