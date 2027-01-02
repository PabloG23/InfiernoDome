package com.infiernodome.modules.classes.api;

import com.infiernodome.modules.classes.service.ClassesService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/public/classes")
@RequiredArgsConstructor
public class PublicClassesController {

    private final ClassesService classesService;

    @GetMapping("/disciplines")
    public ResponseEntity<List<ClassesService.DisciplineDTO>> getDisciplines() {
        return ResponseEntity.ok(classesService.listActiveDisciplines());
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<ClassesService.SessionDTO>> getSessions(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate start = from != null ? from : LocalDate.now();
        LocalDate end = to != null ? to : start.plusDays(13);
        return ResponseEntity.ok(classesService.listSessions(start, end));
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<ClassesService.SessionDTO>> getNextUpcoming() {
        return ResponseEntity.ok(classesService.listNextUpcomingSessions());
    }
}
