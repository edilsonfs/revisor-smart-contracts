// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Ingressos do Festival Aurora, versão revisada
contract IngressoConforme is Ownable, Pausable, ReentrancyGuard {
    uint256 public constant PRAZO_ARREPENDIMENTO = 7 days;
    uint256 public constant AVISO_PRECO = 48 hours;

    struct Compra {
        uint256 valor;
        uint256 data;
        bool devolvida;
        bool sacada;
    }

    uint256 public preco = 0.05 ether;
    uint256 public precoPendente;
    uint256 public vigenciaPreco;
    mapping(address => Compra[]) public compras;
    address[] public compradores;

    event PrecoAgendado(uint256 novo, uint256 vigencia);
    event Reembolso(address indexed consumidor, uint256 indice, uint256 valor);
    event Saque(uint256 valor);

    constructor(address dono) Ownable(dono) {}

    function comprar() external payable whenNotPaused {
        _aplicarPrecoAgendado();
        require(msg.value == preco, "valor incorreto");
        if (compras[msg.sender].length == 0) compradores.push(msg.sender);
        compras[msg.sender].push(Compra(msg.value, block.timestamp, false, false));
    }

    function agendarPreco(uint256 novo) external onlyOwner {
        precoPendente = novo;
        vigenciaPreco = block.timestamp + AVISO_PRECO;
        emit PrecoAgendado(novo, vigenciaPreco);
    }

    /// @notice Devolve uma compra feita há no máximo 7 dias. Funciona mesmo com as vendas pausadas.
    function arrepender(uint256 i) external nonReentrant {
        Compra storage c = compras[msg.sender][i];
        require(!c.devolvida && !c.sacada, "ja liquidada");
        require(block.timestamp <= c.data + PRAZO_ARREPENDIMENTO, "prazo expirado");
        c.devolvida = true;
        payable(msg.sender).transfer(c.valor);
        emit Reembolso(msg.sender, i, c.valor);
    }

    function pausar() external onlyOwner {
        _pause();
    }

    function retomar() external onlyOwner {
        _unpause();
    }

    function sacar() external onlyOwner nonReentrant {
        uint256 total;
        for (uint256 k = 0; k < compradores.length; k++) {
            Compra[] storage lista = compras[compradores[k]];
            for (uint256 j = 0; j < lista.length; j++) {
                Compra storage c = lista[j];
                if (!c.devolvida && !c.sacada && block.timestamp > c.data + PRAZO_ARREPENDIMENTO) {
                    c.sacada = true;
                    total += c.valor;
                }
            }
        }
        require(total > 0, "nada liberado");
        (bool ok, ) = payable(owner()).call{value: total}("");
        require(ok, "falha no saque");
        emit Saque(total);
    }

    function _aplicarPrecoAgendado() internal {
        if (precoPendente != 0 && block.timestamp >= vigenciaPreco) {
            preco = precoPendente;
            precoPendente = 0;
        }
    }
}
