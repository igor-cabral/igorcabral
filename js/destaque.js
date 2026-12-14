/* Dados de destaque e funcionalidades dos projetos.
   Fica separado de projects-data.js (que o editor reescreve) para não ser apagado ao salvar.
   Mantenha em formato JSON: o gerador de páginas (_editor/gerar_projetos.py) também lê este arquivo. */
const DESTAQUE = {
  "slug": "menuazul",
  "logo": "/public/images/projects/menuazul/logo-claro.png",
  "eyebrow": "em destaque / sistema sob medida",
  "title": "Menu Azul",
  "text": "Um sistema completo para restaurantes, bares e lanchonetes: cardápio digital por QR Code, delivery, cozinha e caixa conversando entre si, em um só lugar. Criei do zero, do banco de dados à interface.",
  "stack": [
    "JavaScript",
    "Supabase",
    "Cloudflare Workers",
    "IA (Gemini)"
  ]
};

const FUNCIONALIDADES = {
  "menuazul": {
    "title": "O que o sistema faz",
    "items": [
      {
        "t": "Cardápio por QR Code",
        "d": "Cada mesa tem o seu QR Code. O cliente abre o cardápio no celular e faz o pedido, sem baixar nada."
      },
      {
        "t": "Delivery e retirada",
        "d": "Taxa de entrega, pedido mínimo e formas de pagamento. O cliente acompanha o pedido pelo celular."
      },
      {
        "t": "Painel da cozinha",
        "d": "Os pedidos chegam por setor (cozinha e bar), com tipo de entrega, endereço e troco quando for delivery."
      },
      {
        "t": "Caixa",
        "d": "Fechamento de contas, pagamentos, aba própria para delivery e impressão em bobina de 58 ou 80 mm."
      },
      {
        "t": "Alertas para o garçom",
        "d": "Aviso com alarme que se repete até alguém confirmar, para nenhuma mesa ficar esperando."
      },
      {
        "t": "Sugestão “combina com”",
        "d": "Depois do pedido, o cliente vê o que combina com o prato e adiciona com um toque."
      },
      {
        "t": "Pratos em 3D e AR",
        "d": "O cliente vê o prato em 3D e pode “colocá-lo” na própria mesa pela câmera do celular."
      },
      {
        "t": "Assistente de IA",
        "d": "O dono pergunta sobre vendas e horários e recebe sugestões de combos e promoções, aplicadas só com um clique e com opção de desfazer."
      },
      {
        "t": "Vários restaurantes, uma plataforma",
        "d": "Painel de administração para cadastrar restaurantes, equipes e acessos, com bloqueio imediato quando necessário."
      }
    ]
  },
  "loucas-por-canetas": {
    "title": "O que o sistema faz",
    "items": [
      {
        "t": "Prévia do nome ao vivo",
        "d": "O cliente digita o nome da criança e vê as etiquetas na hora, em quatro cores, antes mesmo de começar o pedido."
      },
      {
        "t": "Temas, etiquetas e kits",
        "d": "Etiquetas vendidas por folha ou kits prontos, com tamanhos, preços e opções de quantidade editáveis em cada produto."
      },
      {
        "t": "Vários nomes no mesmo pedido",
        "d": "Nome e turma de cada criança, com a opção de adicionar outro nome ou outro tema, e conferência antes de confirmar."
      },
      {
        "t": "Pix e cartão no site",
        "d": "Pagamento sem sair da página, com Mercado Pago. O pedido só aparece no painel depois de aprovado, mesmo se o cliente fechar a aba."
      },
      {
        "t": "Cobrança pelo WhatsApp",
        "d": "Com o pagamento online desligado, o pedido vira uma reserva e a cobrança segue por mensagem, já com o texto pronto."
      },
      {
        "t": "Painel de pedidos",
        "d": "Acompanhe cada pedido do início ao fim: novo, cobrado, pago, em produção, pronto e entregue, com taxa de entrega lançada à parte."
      },
      {
        "t": "Lista de produção",
        "d": "Uma tela só com o que precisa ser impresso, dos pedidos pagos. Marque “feito” conforme imprime."
      },
      {
        "t": "Prazo e encerramento",
        "d": "A loja define até quando recebe pedidos. Depois do prazo, o site avisa e esconde os botões de compra."
      },
      {
        "t": "Acesso restrito e proteção",
        "d": "Só administradores acessam os dados, o banco tem regras de segurança e o mesmo WhatsApp faz no máximo 5 pedidos por hora."
      }
    ]
  },
  "niver-manu": {
    "title": "O que tem no convite",
    "items": [
      {
        "t": "Envelope animado",
        "d": "O convite chega fechado. Ao tocar, o envelope abre e revela o cartão, como receber uma carta."
      },
      {
        "t": "Colagem para mexer",
        "d": "Laços, coroa, balões e outros adesivos que o convidado pode arrastar, em cima da foto da aniversariante."
      },
      {
        "t": "Contagem regressiva",
        "d": "Dias, horas, minutos e segundos até a festa, atualizando ao vivo na tela."
      },
      {
        "t": "Confete",
        "d": "Um botão que solta confete na tela. Pequenos detalhes que fazem o convidado sorrir."
      },
      {
        "t": "Mapa e agenda",
        "d": "Um toque abre a rota no Google Maps e outro salva a data e o horário direto na agenda do celular."
      },
      {
        "t": "Claro e escuro",
        "d": "O convite se adapta ao modo claro ou escuro do aparelho e respeita a área segura dos celulares."
      }
    ]
  }
};
