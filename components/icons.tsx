import React from 'react';
import {
  RotateCw,
  Heart,
  ExternalLink,
  Plus,
  Minus,
  Grid,
  Undo2,
  Redo2,
  Sparkles,
  Download,
  ChevronDown,
  Send
} from 'lucide-react';

export const RefreshIcon = ({ className }: { className?: string }) => (
  <RotateCw className={className} />
);

export const HeartIcon = ({ className, filled }: { className?: string, filled?: boolean }) => (
  <Heart className={className} fill={filled ? '#EC4899' : 'none'} color={filled ? '#EC4899' : 'currentColor'} />
);

export const ExternalLinkIcon = ({ className }: { className?: string }) => (
  <ExternalLink className={className} />
);

export const PlusIcon = ({ className }: { className?: string }) => (
  <Plus className={className} />
);

export const MinusIcon = ({ className }: { className?: string }) => (
  <Minus className={className} />
);

export const GridIcon = ({ className }: { className?: string }) => (
  <Grid className={className} />
);

export const UndoIcon = ({ className }: { className?: string }) => (
  <Undo2 className={className} />
);

export const RedoIcon = ({ className }: { className?: string }) => (
  <Redo2 className={className} />
);

export const SparklesIcon = ({ className }: { className?: string }) => (
  <Sparkles className={className} />
);

export const DownloadIcon = ({ className }: { className?: string }) => (
  <Download className={className} />
);

export const ChevronDownIcon = ({ className }: { className?: string }) => (
  <ChevronDown className={className} />
);

export const SendIcon = ({ className }: { className?: string }) => (
  <Send className={className} />
);