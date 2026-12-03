package com.example.proyec_herramientas;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class ProyecHerramientasApplication {

	public static void main(String[] args) {
		SpringApplication.run(ProyecHerramientasApplication.class, args);
	}

	@Bean
	public ApplicationRunner debugBeans(ApplicationContext ctx) {
		return args -> {
			System.out.println(">>> BEANS: " + ctx.getBeanDefinitionCount());
			for (String name : ctx.getBeanDefinitionNames()) {
				if (name.toLowerCase().contains("security") || name.toLowerCase().contains("token") || name.toLowerCase().contains("config")) {
					System.out.println(">>> BEAN: " + name + " = " + ctx.getBean(name).getClass().getName());
				}
			}
		};
	}

}
