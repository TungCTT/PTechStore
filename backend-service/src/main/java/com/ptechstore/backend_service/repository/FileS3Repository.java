package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.FileS3;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FileS3Repository extends JpaRepository<FileS3, String> {
}

