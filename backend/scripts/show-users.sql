-- Script SQL para ver usuários cadastrados
-- Execute este script no seu cliente MySQL (MySQL Workbench, DBeaver, etc.)

USE gestor_treino;

-- Ver todos os usuários
SELECT 
    id,
    email,
    name,
    role,
    CASE 
        WHEN password IS NOT NULL THEN '*** (hash bcrypt)'
        ELSE 'SEM SENHA'
    END as senha_status,
    createdAt,
    updatedAt
FROM User
ORDER BY createdAt DESC;

-- Ver apenas email e nome (mais simples)
SELECT 
    email,
    name,
    role
FROM User;

-- Contar usuários
SELECT COUNT(*) as total_usuarios FROM User;








