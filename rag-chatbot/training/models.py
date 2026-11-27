from typing import Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F


class TextCNNIntentModel(nn.Module):
    """
    Multi-scale 1D-CNN cho phan loai intent nhanh & nhe.
    Tra ve (logits [B, num_classes], embedding [B, emb_dim]) de ho tro OOD Centroid Distance.
    """

    def __init__(
        self,
        vocab_size: int,
        num_classes: int = 5,
        word_emb_dim: int = 128,
        num_filters: int = 96,
        kernel_sizes: Tuple[int, ...] = (2, 3, 4),
        proj_dim: int = 128,
        dropout: float = 0.25,
        pad_idx: int = 0,
    ) -> None:
        super().__init__()
        self.pad_idx = pad_idx
        self.embedding_layer = nn.Embedding(vocab_size, word_emb_dim, padding_idx=pad_idx)
        self.convs = nn.ModuleList([
            nn.Conv1d(in_channels=word_emb_dim, out_channels=num_filters, kernel_size=k, padding=k // 2)
            for k in kernel_sizes
        ])
        conv_out_dim = num_filters * len(kernel_sizes)
        self.dropout = nn.Dropout(dropout)
        self.proj = nn.Linear(conv_out_dim, proj_dim)
        self.norm = nn.LayerNorm(proj_dim)
        self.classifier = nn.Linear(proj_dim, num_classes)

    def forward(self, input_ids: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        mask = (input_ids != self.pad_idx).unsqueeze(-1).float()  # [B, L, 1]
        x = self.embedding_layer(input_ids) * mask  # [B, L, E]
        x = x.transpose(1, 2)  # [B, E, L]

        pooled_outputs = []
        for conv in self.convs:
            h = F.relu(conv(x))  # [B, C, L']
            p = torch.amax(h, dim=2)  # [B, C]
            pooled_outputs.append(p)

        cat = torch.cat(pooled_outputs, dim=1)  # [B, C * len(K)]
        emb = F.relu(self.norm(self.proj(self.dropout(cat))))  # [B, proj_dim]
        logits = self.classifier(self.dropout(emb))  # [B, num_classes]
        return logits, emb


class BiLSTMIntentModel(nn.Module):
    """
    2-layer Bidirectional LSTM + Masked Additive Attention Pooling.
    Khong dung pack_padded_sequence de export ONNX dynamic axes sach se.
    """

    def __init__(
        self,
        vocab_size: int,
        num_classes: int = 5,
        word_emb_dim: int = 128,
        hidden_dim: int = 96,
        num_layers: int = 2,
        proj_dim: int = 128,
        dropout: float = 0.25,
        pad_idx: int = 0,
    ) -> None:
        super().__init__()
        self.pad_idx = pad_idx
        self.embedding_layer = nn.Embedding(vocab_size, word_emb_dim, padding_idx=pad_idx)
        self.lstm = nn.LSTM(
            input_size=word_emb_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            bidirectional=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        lstm_out_dim = hidden_dim * 2
        self.attn_score = nn.Sequential(
            nn.Linear(lstm_out_dim, hidden_dim),
            nn.Tanh(),
            nn.Linear(hidden_dim, 1),
        )
        self.dropout = nn.Dropout(dropout)
        self.proj = nn.Linear(lstm_out_dim, proj_dim)
        self.norm = nn.LayerNorm(proj_dim)
        self.classifier = nn.Linear(proj_dim, num_classes)

    def forward(self, input_ids: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        mask = (input_ids != self.pad_idx)  # [B, L]
        x = self.embedding_layer(input_ids)  # [B, L, E]
        seq_out, _ = self.lstm(self.dropout(x))  # [B, L, 2*H]

        scores = self.attn_score(seq_out).squeeze(-1)  # [B, L]
        scores = scores.masked_fill(~mask, -1e4)
        attn_weights = torch.softmax(scores, dim=1).unsqueeze(-1)  # [B, L, 1]
        pooled = torch.sum(seq_out * attn_weights, dim=1)  # [B, 2*H]

        emb = F.relu(self.norm(self.proj(self.dropout(pooled))))  # [B, proj_dim]
        logits = self.classifier(self.dropout(emb))  # [B, num_classes]
        return logits, emb


class PhoBERTIntentModel(nn.Module):
    """
    Fine-tuned vinai/phobert-base-v2 voi Masked Mean Pooling + 5 Sigmoid Heads.
    """

    def __init__(
        self,
        pretrained_name: str = "vinai/phobert-base-v2",
        num_classes: int = 5,
        proj_dim: int = 256,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()
        from transformers import AutoModel

        self.encoder = AutoModel.from_pretrained(pretrained_name)
        hidden_size = int(self.encoder.config.hidden_size)
        self.dropout = nn.Dropout(dropout)
        self.proj = nn.Linear(hidden_size, proj_dim)
        self.norm = nn.LayerNorm(proj_dim)
        self.classifier = nn.Linear(proj_dim, num_classes)

    def forward(
        self,
        input_ids: torch.Tensor,
        attention_mask: torch.Tensor,
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        outputs = self.encoder(input_ids=input_ids, attention_mask=attention_mask)
        token_embeddings = outputs.last_hidden_state  # [B, L, H]
        mask_expanded = attention_mask.unsqueeze(-1).float()  # [B, L, 1]
        sum_emb = torch.sum(token_embeddings * mask_expanded, dim=1)
        denom = torch.clamp(mask_expanded.sum(dim=1), min=1e-6)
        mean_pooled = sum_emb / denom  # [B, H]

        emb = F.gelu(self.norm(self.proj(self.dropout(mean_pooled))))  # [B, proj_dim]
        logits = self.classifier(self.dropout(emb))  # [B, num_classes]
        return logits, emb
