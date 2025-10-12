const express = require("express");
const cors = require("cors");

// 2. Initialize the app BEFORE using it
const app = express();

// 3. Middlewares
app.use(cors());
app.use(express.json());
app.use(cors({
  origin: '*', // or restrict later
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

require('dotenv').config();

const Blockchain = require('./blockchain/Blockchain');
const P2PServer = require('./network/p2pserver');
const { supabase } = require('./utils/supabaseClient');


const PORT = process.env.PORT || 3001;

// Initialize blockchain and P2P server
const blockchain = new Blockchain();
const p2pServer = new P2PServer(blockchain, process.env.P2P_PORT || 5001);

app.use(express.json());

// Routes
app.post('/api/transaction', async (req, res) => {
  try {
    const { userId, fullName, email, productIds, categories, paymentStatus, totalAmount } = req.body;

    // Create transaction data
    const transactionData = {
      userId,
      fullName,
      email,
      productIds,
      categories,
      paymentStatus,
      totalAmount,
      timestamp: Date.now()
    };

    // Add to pending transactions
    blockchain.addTransaction(transactionData);
    
    // Broadcast to network
    p2pServer.broadcastTransaction(transactionData);

    // Mine the block (in real scenario, this would be done by miners)
    blockchain.minePendingTransactions('miner_address');

    // Broadcast the new block
    const latestBlock = blockchain.getLatestBlock();
    p2pServer.broadcastBlock(latestBlock);

    // Update Supabase after blockchain confirmation
    await updateSupabasePaymentStatus(userId, productIds);

    res.json({
      success: true,
      message: 'Transaction added to blockchain',
      blockHash: latestBlock.hash,
      transactionHash: latestBlock.data[0].travelHash
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/blockchain', (req, res) => {
  res.json({
    chain: blockchain.getBlockchainData(),
    length: blockchain.chain.length
  });
});

app.get('/api/validate', (req, res) => {
  const isValid = blockchain.isChainValid();
  res.json({ valid: isValid, length: blockchain.chain.length });
});

async function updateSupabasePaymentStatus(userId, productIds) {
  try {
    // Fetch current consumer profile
    const { data: consumerProfile, error } = await supabase
      .from('consumer_profiles')
      .select('booked_travels')
      .eq('id', userId)
      .single();

    if (error) throw error;

    // Update payment status
    const updatedTravels = consumerProfile.booked_travels.map(travel => {
      if (productIds.includes(travel.product_id)) {
        return {
          ...travel,
          payment_status: 'complete',
          blockchain_verified: true,
          verified_at: new Date().toISOString()
        };
      }
      return travel;
    });

    // Update in Supabase
    const { error: updateError } = await supabase
      .from('consumer_profiles')
      .update({ booked_travels: updatedTravels })
      .eq('id', userId);

    if (updateError) throw updateError;

    console.log('Supabase payment status updated successfully');
  } catch (error) {
    console.error('Error updating Supabase:', error);
  }
}

// Start servers
app.listen(PORT, () => {
  console.log(`Blockchain API server running on port ${PORT}`);
});

p2pServer.listen();