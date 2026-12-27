package com.printtogether;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PrintTogetherApplication {

    public static void main(String[] args) {
        SpringApplication.run(PrintTogetherApplication.class, args);
    }
}
