"use client";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useState, useEffect } from "react";

const ABI = [
  { inputs: [{ internalType: "string", name: "text", type: "string" }], name: "post", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [{ internalType: "uint256", name: "id", type: "uint256" }], name: "like", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [{ internalType: "uint256", name: "from", type: "uint256" }, { internalType: "uint256", name: "count", type: "uint256" }], name: "getMessages", outputs: [{ components: [{ internalType: "address", name: "author", type: "address" }, { internalType: "string", name: "text", type: "string" }, { internalType: "uint256", name: "timestamp", type: "uint256" }, { internalType: "uint256", name: "likes", type: "uint256" }], internalType: "struct Board.Message[]", name: "", type: "tuple[]" }], stateMutability: "view", type: "function" },
  { inputs: [], name: "totalMessages", outputs: [{ internalType: "uint256", name: "", type: "uint256" }], stateMutability: "view", type: "function" },
] as const;

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000") as `0x${string}`;

export default function BoardApp() {
  const { address, isConnected } = useAccount();
  const [text, setText] = useState("");
  const [success, setSuccess] = useState(false);

  const { data: total, refetch: refetchTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalMessages" });
  const count = total ? Number(total) : 0;
  const from = count > 20 ? count - 20 : 0;
  const { data: messages, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMessages", args: [BigInt(from), BigInt(20)] });

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => { if (isSuccess) { refetch(); refetchTotal(); setSuccess(true); setText(""); setTimeout(() => setSuccess(false), 3000); } }, [isSuccess]);

  const fmt = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  const timeAgo = (ts: bigint) => {
    const s = Math.floor(Date.now() / 1000 - Number(ts));
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`;
    return `${Math.floor(s/86400)}d ago`;
  };

  const sorted = messages ? [...messages].reverse() : [];

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📋</span>
          <span className="font-bold text-lg">Arc Board</span>
          <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">{count} posts</span>
        </div>
        <ConnectButton />
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-br from-blue-300 to-cyan-400 bg-clip-text text-transparent">On-Chain Message Board</h1>
          <p className="text-gray-400">Post a message. It lives on Arc forever.</p>
        </div>

        {isConnected && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3">
            <textarea value={text} onChange={e => setText(e.target.value)} maxLength={280} placeholder="What's on your mind? (max 280 chars)"
              className="w-full bg-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-600 resize-none outline-none border border-gray-700 focus:border-blue-500 transition-colors" rows={3} />
            <div className="flex items-center justify-between">
              <span className="text-gray-600 text-sm">{text.length}/280</span>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "post", args: [text] })}
                disabled={!text.trim() || isPending}
                className="px-6 py-2 font-semibold rounded-xl bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-400 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-100">
                {isPending ? "Posting..." : "Post On-Chain 📋"}
              </button>
            </div>
            {success && <p className="text-green-400 text-sm">✅ Posted on-chain!</p>}
          </div>
        )}

        <div className="space-y-3">
          {sorted.map((msg, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <a href={`https://testnet.arcscan.app/address/${msg.author}`} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-mono text-sm">{fmt(msg.author)}</a>
                <span className="text-gray-600 text-xs">{timeAgo(msg.timestamp)}</span>
              </div>
              <p className="text-gray-200 leading-relaxed">{msg.text}</p>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "like", args: [BigInt(from + (sorted.length - 1 - i))] })}
                className="text-sm text-gray-500 hover:text-red-400 transition-colors">
                ❤️ {msg.likes.toString()}
              </button>
            </div>
          ))}
          {sorted.length === 0 && <p className="text-center text-gray-600 py-12">No messages yet. Be the first!</p>}
        </div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-sm">Built on Arc Network · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Contract</a></footer>
    </div>
  );
}
