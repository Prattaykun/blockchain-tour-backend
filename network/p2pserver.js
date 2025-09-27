// network/p2pserver.js

const WebSocket = require('ws');
const Blockchain = require('../blockchain/Blockchain');

class P2PServer {
  constructor(blockchain, port) {
    this.blockchain = blockchain;
    this.sockets = [];
    this.port = port;
  }

  listen() {
    const server = new WebSocket.Server({ port: this.port });
    server.on('connection', (socket) => this.connectSocket(socket));
    
    // Connect to other peers
    this.connectToPeers();
    
    console.log(`P2P Server running on port ${this.port}`);
  }

  connectToPeers() {
    const peers = process.env.PEERS ? process.env.PEERS.split(',') : [];
    
    peers.forEach(peer => {
      const socket = new WebSocket(peer);
      socket.on('open', () => this.connectSocket(socket));
      socket.on('error', () => console.log('Connection failed to:', peer));
    });
  }

  connectSocket(socket) {
    this.sockets.push(socket);
    console.log('Socket connected');

    this.messageHandler(socket);
    this.sendChain(socket);
  }

  messageHandler(socket) {
    socket.on('message', (message) => {
      const data = JSON.parse(message);
      
      switch (data.type) {
        case 'CHAIN':
          this.handleChainResponse(data.chain);
          break;
        case 'TRANSACTION':
          this.handleTransaction(data.transaction);
          break;
        case 'BLOCK':
          this.handleBlock(data.block);
          break;
      }
    });
  }

  handleChainResponse(chain) {
    // Simple consensus: accept the longest valid chain
    if (chain.length > this.blockchain.chain.length && 
        this.isValidChain(chain)) {
      this.blockchain.chain = chain;
      console.log('Chain replaced with longer valid chain');
    }
  }

  isValidChain(chain) {
    // Validate the entire chain
    for (let i = 1; i < chain.length; i++) {
      const block = chain[i];
      const previousBlock = chain[i - 1];
      
      // Basic validation checks
      if (block.previousHash !== previousBlock.hash) return false;
      if (block.hash !== this.calculateBlockHash(block)) return false;
    }
    return true;
  }

  calculateBlockHash(block) {
    const SHA256 = require('crypto-js/sha256');
    return SHA256(
      block.index +
      block.previousHash +
      block.timestamp +
      JSON.stringify(block.data) +
      block.nonce
    ).toString();
  }

  syncChains() {
    this.sockets.forEach(socket => {
      this.sendChain(socket);
    });
  }

  sendChain(socket) {
    socket.send(JSON.stringify({
      type: 'CHAIN',
      chain: this.blockchain.chain
    }));
  }

  broadcastTransaction(transaction) {
    this.sockets.forEach(socket => {
      socket.send(JSON.stringify({
        type: 'TRANSACTION',
        transaction: transaction
      }));
    });
  }

  broadcastBlock(block) {
    this.sockets.forEach(socket => {
      socket.send(JSON.stringify({
        type: 'BLOCK',
        block: block
      }));
    });
  }
}

module.exports = P2PServer;