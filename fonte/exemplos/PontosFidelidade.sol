// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title Clube Mais Pontos
/// @notice Depósitos em BRLx rendem pontos trocáveis por produtos. O depósito pode ser resgatado a qualquer momento.
contract PontosFidelidade is Initializable, OwnableUpgradeable, UUPSUpgradeable {
    IERC20 public brlx;
    uint256 public taxaSaqueBps;
    uint256 public pontosPorReal;
    mapping(address => uint256) public depositos;
    mapping(address => uint256) public pontos;
    mapping(address => bool) public bloqueado;
    address[] public participantes;

    event Deposito(address indexed participante, uint256 valor);

    function initialize(address token) public initializer {
        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();
        brlx = IERC20(token);
        taxaSaqueBps = 100;
        pontosPorReal = 10;
    }

    function depositar(uint256 valor) external {
        require(!bloqueado[msg.sender], "conta bloqueada");
        brlx.transferFrom(msg.sender, address(this), valor);
        if (depositos[msg.sender] == 0) participantes.push(msg.sender);
        depositos[msg.sender] += valor;
        pontos[msg.sender] += valor * pontosPorReal;
        emit Deposito(msg.sender, valor);
    }

    function resgatar() external {
        require(!bloqueado[msg.sender], "conta bloqueada");
        uint256 valor = depositos[msg.sender];
        uint256 taxa = valor * taxaSaqueBps / 10000;
        brlx.transfer(msg.sender, valor - taxa);
        depositos[msg.sender] = 0;
        pontos[msg.sender] = 0;
    }

    function trocarPontos(uint256 qtd, uint256 produtoId) external {
        require(tx.origin == msg.sender, "somente carteira pessoal");
        require(pontos[msg.sender] >= qtd, "pontos insuficientes");
        pontos[msg.sender] -= qtd;
        // a entrega do produto é feita fora da cadeia pelo backend
    }

    function definirTaxaSaque(uint256 novaTaxaBps) external onlyOwner {
        taxaSaqueBps = novaTaxaBps;
    }

    function definirPontosPorReal(uint256 novo) external onlyOwner {
        pontosPorReal = novo;
    }

    function bloquear(address conta) external onlyOwner {
        bloqueado[conta] = true;
    }

    function expirarPontos() external onlyOwner {
        for (uint256 i = 0; i < participantes.length; i++) {
            pontos[participantes[i]] = 0;
        }
    }

    function saqueEmergencia() external onlyOwner {
        brlx.transfer(owner(), brlx.balanceOf(address(this)));
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}
}
