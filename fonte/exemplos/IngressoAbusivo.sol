// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/// @title Venda de ingressos do Festival Aurora
/// @notice Cada compra registra um ingresso para a carteira do comprador.
contract IngressoAbusivo is Ownable, Pausable {
    uint256 public preco = 0.05 ether;
    mapping(address => uint256) public ingressos;

    constructor() Ownable(msg.sender) {}

    function comprar() external payable whenNotPaused {
        require(msg.value == preco, "valor incorreto");
        ingressos[msg.sender] += 1;
    }

    function transferirIngresso(address para) external whenNotPaused {
        require(ingressos[msg.sender] > 0, "sem ingresso");
        ingressos[msg.sender] -= 1;
        ingressos[para] += 1;
    }

    function alterarPreco(uint256 novo) external onlyOwner {
        preco = novo;
    }

    function pausar() external onlyOwner {
        _pause();
    }

    function cancelarIngresso(address titular) external onlyOwner {
        ingressos[titular] = 0;
    }

    function sacar() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}
