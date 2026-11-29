import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, OneToMany, JoinColumn, Unique,
} from 'typeorm';

export type Role = 'ESTUDANTE' | 'PROPRIETARIO' | 'ADMIN';
// Status do anúncio (quarto): EM_ANALISE -> ATIVO <-> ALUGADO ; OCULTO (denunciado) ; REJEITADO
export type RoomStatus = 'EM_ANALISE' | 'ATIVO' | 'ALUGADO' | 'OCULTO' | 'REJEITADO';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() nome: string;
  @Column({ nullable: true }) cpf: string;
  @Column({ nullable: true }) telefone: string;
  @Column({ unique: true }) email: string;
  @Column({ nullable: true }) fotoPerfil: string;
  @Column() senhaHash: string;
  @Column({ default: 'ESTUDANTE' }) role: Role;
  // RF001/RF002/RF022: EM_ANALISE | VERIFICADO | PENDENTE_CORRECAO
  @Column({ default: 'EM_ANALISE' }) statusVerificacao: string;
  @Column({ nullable: true }) documentoArquivo: string;
  @Column({ nullable: true }) motivoRecusa: string;
  @Column({ nullable: true }) universidade: string;
  @Column({ nullable: true }) matricula: string;
  @Column({ nullable: true }) semestreIngresso: string;
  @Column('simple-array', { nullable: true }) estiloVida: string[];
  @Column({ default: false }) buscaCompartilhado: boolean;
  @Column({ default: false }) banido: boolean;
  @CreateDateColumn() createdAt: Date;
}

@Entity()
export class Property {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'ownerId' }) owner: User;
  @Column() ownerId: string;
  @Column() titulo: string;
  @Column('text', { nullable: true }) descricao: string | null;
  @Column() tipoImovel: string;
  @Column() endereco: string;
  @Column({ nullable: true }) numero: string;
  @Column() bairro: string;
  @Column({ nullable: true }) cep: string;
  @Column('float') latitude: number;
  @Column('float') longitude: number;
  @Column('jsonb', { default: {} }) especificacoes: Record<string, unknown>;
  @Column('simple-array', { nullable: true }) contasInclusas: string[];
  @Column('simple-array', { nullable: true }) regras: string[];
  @Column('simple-array', { nullable: true }) tags: string[];
  @Column({ nullable: true }) publicoAlvo: string;
  @Column('jsonb', { default: {} }) fotos: Record<string, string[]>;
  @OneToMany(() => Room, (r) => r.property) rooms: Room[];
  @CreateDateColumn() createdAt: Date;
}

@Entity()
export class Room {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => Property, (p) => p.rooms, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyId' }) property: Property;
  @Column() propertyId: string;
  @Column() nome: string;
  @Column() tipoVaga: string; // INDIVIDUAL | COMPARTILHADO | IMOVEL_COMPLETO
  @Column('float') valorMensal: number;
  @Column({ default: 'EM_ANALISE' }) status: RoomStatus;
  @Column({ nullable: true }) motivoRejeicao: string;
  @Column('jsonb', { default: [] }) historicoPreco: { valor: number; em: string }[];
  @CreateDateColumn() createdAt: Date;
}

@Entity() @Unique(['userId', 'roomId'])
export class Favorite {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() userId: string;
  @ManyToOne(() => Room, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'roomId' }) room: Room;
  @Column() roomId: string;
}

@Entity()
export class Visit {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => Room, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'roomId' }) room: Room;
  @Column() roomId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'studentId' }) student: User;
  @Column() studentId: string;
  @Column() ownerId: string;
  @Column() tipo: string; // PRESENCIAL | VIDEO
  @Column() data: string; // YYYY-MM-DD
  @Column() horario: string; // HH:mm
  @Column({ nullable: true }) observacao: string;
  @Column({ default: 'PENDENTE' }) status: string; // PENDENTE | ACEITA | RECUSADA
  @CreateDateColumn() createdAt: Date;
}

@Entity() @Unique(['studentId', 'roomId'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'studentId' }) student: User;
  @Column() studentId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'ownerId' }) owner: User;
  @Column() ownerId: string;
  @ManyToOne(() => Room, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'roomId' }) room: Room;
  @Column() roomId: string;
  @CreateDateColumn() createdAt: Date;
}

@Entity()
export class Message {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() conversationId: string;
  @Column() senderId: string;
  @Column('text') texto: string;
  @Column({ default: false }) lido: boolean;
  @CreateDateColumn() createdAt: Date;
}

// Registro de moradia (SEM contrato): o proprietário confirma que o estudante morou/mora no quarto.
// Necessário para RF019 / RF020 ("moradia confirmada pelo proprietário e encerrada").
@Entity()
export class Stay {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => Room, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'roomId' }) room: Room;
  @Column() roomId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'studentId' }) student: User;
  @Column() studentId: string;
  @Column() ownerId: string;
  @Column({ default: 'ATIVA' }) status: string; // ATIVA | ENCERRADA
  @CreateDateColumn() inicio: Date;
  @Column({ type: 'timestamp', nullable: true }) fim: Date;
}

@Entity() @Unique(['stayId', 'alvo'])
export class Review {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() stayId: string;
  @Column() roomId: string;
  @Column() autorId: string;
  @Column({ nullable: true }) alvoUserId: string; // inquilino avaliado (alvo INQUILINO)
  @Column() alvo: string; // IMOVEL | INQUILINO
  @Column('jsonb', { default: {} }) notas: Record<string, number>;
  @Column('float') nota: number; // média 1..5
  @Column('text', { nullable: true }) comentario: string;
  @Column({ default: false }) recomenda: boolean;
  @CreateDateColumn() createdAt: Date;
}

@Entity()
export class Report {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => Room, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'roomId' }) room: Room;
  @Column() roomId: string;
  @Column() autorId: string;
  @Column() motivo: string;
  @Column('text', { nullable: true }) detalhes: string;
  @Column({ default: 'ABERTA' }) status: string; // ABERTA | RESOLVIDA
  @Column({ nullable: true }) acao: string; // MANTER | AJUSTE | EXCLUIR | BANIR
  @CreateDateColumn() createdAt: Date;
}
