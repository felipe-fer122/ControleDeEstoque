const SUPABASE_URL = 'https://coychcmgfesvkgjbpzgl.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNveWNoY21nZmVzdmtnamJwemdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0MDU5OTksImV4cCI6MjA5Mjk4MTk5OX0.7-_-Mr52m_iTNjfHUIPUsZQjVRqQioTQ4bzv_JSmiko';

let idEdicao = null;

const form = document.querySelector('#meuForm');
const statusMsg = document.querySelector('#statusMsg');
const btnSalvar = document.querySelector('#btnSalvar');

const inputQuantidade = document.querySelector('#quantidade');
const inputPrecoUnitario = document.querySelector('#preco_unitario');
const inputValorTotal = document.querySelector('#valor_total');
const inputImagemUrl = document.querySelector('#imagem_url'); // Mapeamento do novo input

// Imagem padrão caso o usuário não envie um link válido
const IMAGEM_PADRAO = 'https://placehold.co/150x150?text=Sem+Foto';

/**
 * FUNÇÃO AUXILIAR: CALCULAR VALOR TOTAL EM TEMPO REAL NA TELA
 */
function calcularTotalAutomatico() {
    const qtd = parseFloat(inputQuantidade.value) || 0;
    const preco = parseFloat(inputPrecoUnitario.value) || 0;
    inputValorTotal.value = (qtd * preco).toFixed(2);
}

inputQuantidade.addEventListener('input', calcularTotalAutomatico);
inputPrecoUnitario.addEventListener('input', calcularTotalAutomatico);

/**
 * 1. CARREGAR REGISTROS
 */
async function carregarRegistros() {
    const listaProdutos = document.querySelector('#listaProdutos');
    try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=*&order=id.desc`, {
            method: 'GET',
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`
            }
        });

        const dados = await response.json();
        listaProdutos.innerHTML = '';

        dados.forEach(produto => {
            const div = document.createElement('div');
            div.className = 'aluno-card'; 

            const nome = produto.nome || 'Sem nome';
            const quantidade = produto.quantidade !== undefined ? produto.quantidade : (produto.nota1 || 0);
            const preco_unitario = produto.preco_unitario !== undefined ? produto.preco_unitario : (produto.nota2 || 0);
            const valor_total = produto.valor_total !== undefined ? produto.valor_total : (produto.nota3 || 0);
            const categoria = produto.categoria || produto.nota4 || 'Não informada';
            
            // Trata a URL da imagem vinda do banco (verifica se existe na coluna imagem_url ou nota5)
            const imagem = produto.imagem_url || produto.nota5 || IMAGEM_PADRAO;

            div.innerHTML = `
                <img src="${imagem}" class="produto-img" alt="${nome}" onerror="this.src='${IMAGEM_PADRAO}'">
                <div class="detalhes-produto">
                    <div class="info">
                        <strong>${nome}</strong> <small style="background: #1e3c72; color: white; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem;">${categoria}</small><br>
                        <span>Qtd: ${quantidade} | Preço: R$ ${parseFloat(preco_unitario).toFixed(2)}</span><br>
                        <strong>Total: R$ ${parseFloat(valor_total).toFixed(2)}</strong>
                    </div>
                    <div class="acoes">
                        <button class="btn-editar" onclick="window.prepararEdicao(${produto.id}, '${nome}', '${imagem}', ${quantidade}, ${preco_unitario}, ${valor_total}, '${categoria}')">Editar</button>
                        <button class="btn-excluir" onclick="window.excluirRegistro(${produto.id})">Excluir</button>
                    </div>
                </div>
            `;
            
            listaProdutos.appendChild(div);
        });
    } catch (error) {
        console.error("Erro ao carregar:", error);
    }
}

/**
 * 2. SALVAR OU ATUALIZAR
 */
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome = document.querySelector('#nome').value;
    const imagem_url = inputImagemUrl.value;
    const quantidade = parseFloat(inputQuantidade.value) || 0;
    const preco_unitario = parseFloat(inputPrecoUnitario.value) || 0;
    const valor_total = quantidade * preco_unitario; 
    const categoria = document.querySelector('#categoria').value;

    const metodo = idEdicao ? 'PATCH' : 'POST';
    const url = idEdicao
        ? `${SUPABASE_URL}/rest/v1/produtos?id=eq.${idEdicao}`
        : `${SUPABASE_URL}/rest/v1/produtos`;

    statusMsg.textContent = "Processando...";

    try {
        const response = await fetch(url, {
            method: metodo,
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                nome: nome,
                quantidade: quantidade, 
                preco_unitario: preco_unitario, 
                valor_total: valor_total, 
                categoria: categoria,
                imagem_url: imagem_url // Altere para "nota5: imagem_url" se sua coluna no banco usar o padrão antigo
            })
        });

        if (response.ok) {
            statusMsg.textContent = "Sucesso!";
            apagarCampos();
            carregarRegistros();
        } else {
            const erro = await response.json();
            statusMsg.textContent = "Erro: " + erro.message;
        }
    } catch (error) {
        statusMsg.textContent = "Erro de conexão.";
    }
});

/**
 * 3. PREPARAR EDIÇÃO
 */
window.prepararEdicao = function (id, nome, imagem, quantidade, preco_unitario, valor_total, categoria) {
    idEdicao = id;
    document.querySelector('#nome').value = nome;
    inputImagemUrl.value = imagem === IMAGEM_PADRAO ? '' : imagem;
    inputQuantidade.value = quantidade;
    inputPrecoUnitario.value = preco_unitario;
    inputValorTotal.value = parseFloat(valor_total).toFixed(2);
    document.querySelector('#categoria').value = categoria;

    btnSalvar.textContent = "Atualizar Dados";
    btnSalvar.style.backgroundColor = "#ffc107"; 
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/**
 * 4. EXCLUIR E LIMPAR
 */
window.excluirRegistro = async function (id) {
    if (!confirm("Deseja excluir este registro?")) return;
    try {
        await fetch(`${SUPABASE_URL}/rest/v1/produtos?id=eq.${id}`, {
            method: 'DELETE',
            headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
        });
        carregarRegistros();
    } catch (e) { alert("Erro ao excluir"); }
};

window.apagarCampos = function () {
    form.reset();
    idEdicao = null;
    btnSalvar.textContent = "Calcular e Salvar";
    btnSalvar.style.backgroundColor = "";
    statusMsg.textContent = "";
};

// Inicializa a tabela
carregarRegistros();