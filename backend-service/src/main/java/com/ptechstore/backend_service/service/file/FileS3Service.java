package com.ptechstore.backend_service.service.file;

import com.ptechstore.backend_service.dto.response.FileS3Response;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.FileS3;
import com.ptechstore.backend_service.repository.FileS3Repository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FileS3Service implements IFileS3Service {
    S3Service s3Service;
    FileS3Repository fileS3Repository;

    @Override
    @Transactional
    public FileS3Response uploadFile(MultipartFile multipartFile, String name) {
        if (multipartFile == null || multipartFile.isEmpty()) {
            throw new AppException(ErrorCode.FILE_EMPTY);
        }

        String fileKey = s3Service.generateKey(multipartFile);
        String fileUrl = s3Service.uploadFileWithKey(multipartFile, fileKey);

        String resolvedName = StringUtils.hasText(name)
                ? name
                : (StringUtils.hasText(multipartFile.getOriginalFilename())
                        ? multipartFile.getOriginalFilename()
                        : fileKey);

        FileS3 fileS3 = FileS3.builder()
                .name(resolvedName)
                .fileKey(fileKey)
                .fileUrl(fileUrl)
                .build();

        return toResponse(fileS3Repository.saveAndFlush(fileS3));
    }

    @Override
    @Transactional
    public List<FileS3Response> uploadMultipleFiles(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new AppException(ErrorCode.FILE_EMPTY);
        }
        return files.stream()
                .map(file -> uploadFile(file, file.getOriginalFilename()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<FileS3Response> getAllFiles() {
        return fileS3Repository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteFile(String fileId) {
        FileS3 fileS3 = fileS3Repository.findById(fileId)
                .orElseThrow(() -> new AppException(ErrorCode.FILE_NOT_EXISTED));
        s3Service.deleteFile(fileS3.getFileKey());
        fileS3Repository.delete(fileS3);
    }

    private FileS3Response toResponse(FileS3 fileS3) {
        return FileS3Response.builder()
                .id(fileS3.getId())
                .name(fileS3.getName())
                .fileKey(fileS3.getFileKey())
                .fileUrl(fileS3.getFileUrl())
                .createdAt(fileS3.getCreatedAt())
                .build();
    }
}

