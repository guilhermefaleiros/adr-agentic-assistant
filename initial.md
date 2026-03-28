<feature>
    Estou construindo um Agent para auxiliar desenvolvedores nível júnior e pleno a construirem ADRs com qualidade, para isso quero criar um sistema multi-agent 
    inicial que seja capaz de criar uma sessão com o desenvolvedor onde a IA consiga receber um contexto inicial e ajudar os desenvolvedores com as perguntas corretas ao final gerar um documento MARKDOWN com formato bem estruturado.
</feature>

<requirements>
    - Não lidaremos com front-end nesta primeira release, a ideia é fundamentalmente fornecer uma API para que eu consiga testar via chamada e simular uma interação com o sistema multi-agent
    - Neste primeiro momento não há necessidade de armazenamento permanente (long-term memory)
</requirements>

<tech>
    - O projeto deve utilizar a OpenAI com provider
    - O projeto deve utilizar o Mastra + TypeScript como stack para construção do sistema
</tech>
