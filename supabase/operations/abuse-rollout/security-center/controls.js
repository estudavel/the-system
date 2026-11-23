// Dated audit observations. Never present these as a continuous infrastructure scan.
export const auditDate='2026-11-05';
export const controls=[
 {id:'requests',title:'Limites de requisição',status:'pending',priority:'high',detail:'A solicitação pública tem teto global. Proteção por origem de tráfego e contra abuso ainda precisa ser implementada.'},
 {id:'authentication',title:'Autenticação e sessão',status:'pending',priority:'high',detail:'Proteção contra senhas vazadas estava desativada na auditoria. MFA, recuperação e política efetiva do Auth ainda precisam de revisão.'},
 {id:'authorization',title:'Controle de acesso',status:'reviewed',priority:'normal',detail:'RLS e verificações administrativas foram examinadas com testes sintéticos. Isso não certifica todos os fluxos reais.'},
 {id:'code',title:'Segurança do código',status:'pending',priority:'high',detail:'Há atualizações de dependências e correções de integridade pendentes. XSS e bypass administrativo não foram demonstrados.'},
 {id:'database',title:'Banco de dados',status:'pending',priority:'high',detail:'PostgreSQL 17.6 foi observado. Atualização e recuperação precisam ser planejadas antes de alterar o serviço.'},
 {id:'secrets',title:'Credenciais e chaves',status:'reviewed',priority:'normal',detail:'A varredura de padrões não encontrou candidatos a segredos no escopo examinado. Cofres e histórico completo do GitHub não foram auditados.'},
 {id:'backups',title:'Backups e restauração',status:'unverified',priority:'high',detail:'Cobertura, retenção e restauração do provedor ainda não foram verificadas. Exportar um JSON não comprova recuperação do banco.'},
 {id:'hosting',title:'Hospedagem e ambientes',status:'pending',priority:'high',detail:'Laboratório e produto compartilham Supabase. Separação, CORS e headers precisam de tratamento por ambiente.'},
 {id:'monitoring',title:'Monitoramento e alertas',status:'pending',priority:'normal',detail:'O histórico administrativo existe, mas seus privilégios precisam de ajuste. Alertas e retenção de logs ainda não foram implantados nesta central.'},
 {id:'tests',title:'Testes de segurança',status:'reviewed',priority:'normal',detail:'A auditoria executou 22 testes sintéticos. Automação contínua de análise de código e dependências segue pendente.'},
 {id:'privacy',title:'Privacidade e retenção',status:'unverified',priority:'normal',detail:'Existe procedimento documentado. Atendimento, exclusão, retenção e acesso operacional ainda precisam de comprovação.'},
 {id:'documentation',title:'Procedimentos e incidentes',status:'pending',priority:'normal',detail:'Consolidar migrações, recuperação, rollback e resposta a incidentes; registrar evidências de cada entrega.'}
];

