// blockchain/block.js

const SHA256 = require('crypto-js/sha256');

class Block {
  constructor(index, timestamp, data, previousHash = '') {
    this.index = index;
    this.timestamp = timestamp;
    this.data = this.hashTransactionData(data);
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
    this.nonce = 0;
  }

hashTransactionData(data) {
  if (!data) return {};

  // If genesis block or pre-hashed data is passed
  if (data.userHash && data.travelHash) {
    return data; // already hashed, just return it
  }

  // Normal case
  const {
    userId = '',
    fullName = '',
    email = '',
    productIds = [],
    categories = [],
    paymentStatus = '',
    timestamp = '',
    totalAmount = 0
  } = data;

  return {
    userHash: SHA256(userId + fullName + email).toString(),
    travelHash: SHA256(
      productIds.join('') +
      categories.join('') +
      paymentStatus
    ).toString(),
    metadata: {
      timestamp,
      totalAmount
    }
  };
}


  calculateHash() {
    return SHA256(
      this.index +
      this.previousHash +
      this.timestamp +
      JSON.stringify(this.data) +
      this.nonce
    ).toString();
  }

  mineBlock(difficulty) {
    while (this.hash.substring(0, difficulty) !== Array(difficulty + 1).join('0')) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
    console.log(`Block mined: ${this.hash}`);
  }
}

module.exports = Block;