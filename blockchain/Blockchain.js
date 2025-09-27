// blockchain/Blockchain.js

const Block = require('./block');
const SHA256 = require('crypto-js/sha256');

class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
    this.difficulty = 4;
    this.pendingTransactions = [];
    this.miningReward = 100;
  }

  createGenesisBlock() {
    return new Block(0, Date.now(), {
      userHash: SHA256('genesis').toString(),
      travelHash: SHA256('genesis').toString(),
      metadata: { note: 'Genesis block' }
    }, '0');
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(transactionData) {
    if (!transactionData.userId || !transactionData.productIds) {
      throw new Error('Transaction must include user and product data');
    }

    this.pendingTransactions.push({
      timestamp: Date.now(),
      ...transactionData
    });
  }

  minePendingTransactions(miningRewardAddress) {
    const block = new Block(
      this.chain.length,
      Date.now(),
      this.pendingTransactions,
      this.getLatestBlock().hash
    );

    block.mineBlock(this.difficulty);

    console.log('Block successfully mined!');
    this.chain.push(block);

    this.pendingTransactions = [
      {
        timestamp: Date.now(),
        data: {
          type: 'mining_reward',
          reward: this.miningReward,
          address: miningRewardAddress
        }
      }
    ];
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      if (currentBlock.hash !== currentBlock.calculateHash()) {
        return false;
      }

      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }
    return true;
  }

  getBlockchainData() {
    return this.chain.map(block => ({
      index: block.index,
      timestamp: block.timestamp,
      data: block.data,
      previousHash: block.previousHash,
      hash: block.hash
    }));
  }
}

module.exports = Blockchain;